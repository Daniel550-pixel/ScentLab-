import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Droplets, Clock, Sparkles, Info } from 'lucide-react';
import { Fragrance, ScentJournalEntry } from '../types/fragrance';
import { buildAtelierMannequin } from '../three/mannequinBuilder';
import { createContactShadowTexture } from '../three/proceduralTextures';
import {
  calculateSprayProtocol,
  PULSE_POINTS,
  PulsePointId,
  WearSetting,
} from '../utils/sprayProtocolEngine';
import { SCENT_JOURNAL_STORAGE_KEY } from './ScentJournal';

interface SprayProtocolHUDProps {
  bottle: Fragrance;
  partner: Fragrance | null;
}

type CameraViewKey = 'front' | 'ears' | 'wrist';

const CAMERA_PRESETS: Record<
  CameraViewKey,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  front: { pos: [0.65, 1.42, 2.3], target: [0, 1.06, 0.08], label: 'Voor' },
  ears: { pos: [1.55, 1.66, -0.55], target: [0, 1.56, -0.02], label: 'Achter oren' },
  wrist: { pos: [0.25, 1.48, 1.68], target: [0, 0.84, 0.34], label: 'Polsen' },
};

const _rayPointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3(0.65, 1.42, 2.3);
const _targetCtrlPos = new THREE.Vector3(0, 1.06, 0.08);
const _colorAmber = new THREE.Color('#d7e2ea');
const _colorAmberEmissive = new THREE.Color('#bbccd7');
const _colorSky = new THREE.Color('#38bdf8');
const _colorSkyEmissive = new THREE.Color('#0284c7');
const _colorInactive = new THREE.Color('#525864');
const _colorInactiveEmissive = new THREE.Color('#18181b');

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

function readJournalLongevityAverage(fragranceId: string): number | null {
  try {
    const raw = localStorage.getItem(SCENT_JOURNAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, ScentJournalEntry[]>;
    const entries = parsed?.[fragranceId];
    if (!Array.isArray(entries) || entries.length === 0) return null;
    const hours = entries
      .map((e) => e.longevityHours)
      .filter((h): h is number => typeof h === 'number' && !Number.isNaN(h));
    if (hours.length === 0) return null;
    const avg = hours.reduce((a, b) => a + b, 0) / hours.length;
    return Math.round(avg * 10) / 10;
  } catch {
    return null;
  }
}

export const SprayProtocolHUD: React.FC<SprayProtocolHUDProps> = ({
  bottle,
  partner,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedPoints, setSelectedPoints] = useState<PulsePointId[]>([
    'neck',
    'behind_ears',
    'wrist',
  ]);
  const [setting, setSetting] = useState<WearSetting>('dagelijks');
  const [hoveredPointId, setHoveredPointId] = useState<PulsePointId | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const selectedPointsRef = useRef<PulsePointId[]>(selectedPoints);
  const hoveredPointRef = useRef<PulsePointId | null>(hoveredPointId);
  const roleMapRef = useRef<Record<PulsePointId, 'base' | 'top'>>({
    neck: 'base',
    behind_ears: 'base',
    wrist: 'base',
    chest: 'base',
  });
  const cameraAnimatingRef = useRef(false);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    selectedPointsRef.current = selectedPoints;
    requestRenderRef.current?.();
  }, [selectedPoints]);

  useEffect(() => {
    hoveredPointRef.current = hoveredPointId;
    requestRenderRef.current?.();
  }, [hoveredPointId]);

  const journalAvgLongevity = useMemo(
    () => readJournalLongevityAverage(bottle.id),
    [bottle.id]
  );

  const calculation = useMemo(
    () =>
      calculateSprayProtocol({
        bottle,
        partner,
        selectedPoints,
        setting,
        journalAvgLongevity,
      }),
    [bottle, partner, selectedPoints, setting, journalAvgLongevity]
  );

  useEffect(() => {
    const nextRoles: Record<PulsePointId, 'base' | 'top'> = {
      neck: 'base',
      behind_ears: 'base',
      wrist: 'base',
      chest: 'base',
    };
    for (const alloc of calculation.allocations) {
      nextRoles[alloc.point.id] =
        alloc.assignedRole === 'Laag 2 (Toplaag)' ? 'top' : 'base';
    }
    roleMapRef.current = nextRoles;
    requestRenderRef.current?.();
  }, [calculation.allocations]);

  const togglePoint = (id: PulsePointId) => {
    setSelectedPoints((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const focusCamera = (presetKey: CameraViewKey) => {
    const preset = CAMERA_PRESETS[presetKey];
    _targetCamPos.set(...preset.pos);
    _targetCtrlPos.set(...preset.target);
    cameraAnimatingRef.current = true;
    requestRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('3D mannequin-weergave niet beschikbaar op dit apparaat.');
      return;
    }

    setWebglError(null);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 300);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = new THREE.Color('#0c0c0c');
    scene.background = bgHex;
    scene.fog = new THREE.FogExp2('#0c0c0c', 0.14);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(...CAMERA_PRESETS.front.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.front.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.25;
    controls.maxDistance = 3.6;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.update();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#d7e2ea', '#1b2028', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#f8fafc', 2.4);
    keyLight.position.set(2.4, 3.2, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -1.2;
    keyLight.shadow.camera.right = 1.2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bbccd7', 1.2);
    rimLight.position.set(-2.2, 2.2, -2.1);
    scene.add(rimLight);

    // Subtle Studio Floor & Grounded Radial Contact Shadow
    const floorGeo = new THREE.CircleGeometry(2.6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#121212'),
      roughness: 0.88,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.003;
    scene.add(contactShadow);

    const mannequin = buildAtelierMannequin();
    scene.add(mannequin.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const syncPulseMaterials = (elapsedSec: number) => {
      const activeSet = new Set(selectedPointsRef.current);
      const hovered = hoveredPointRef.current;
      const roles = roleMapRef.current;

      (Object.keys(mannequin.pulseNodes) as PulsePointId[]).forEach((id) => {
        const node = mannequin.pulseNodes[id];
        const isActive = activeSet.has(id);
        const isHovered = hovered === id;
        const isTopLayer = roles[id] === 'top';

        const pulseScale = isActive
          ? 1 + Math.sin(elapsedSec * 3.2) * 0.1 + (isHovered ? 0.18 : 0)
          : isHovered
          ? 1.15
          : 0.82;

        node.beacons.forEach((beacon) => {
          const mat = beacon.material as THREE.MeshStandardMaterial;
          if (isActive) {
            mat.color.copy(isTopLayer ? _colorSky : _colorAmber);
            mat.emissive.copy(isTopLayer ? _colorSkyEmissive : _colorAmberEmissive);
            mat.emissiveIntensity = isHovered ? 1.55 : 0.95;
          } else {
            mat.color.copy(_colorInactive);
            mat.emissive.copy(_colorInactiveEmissive);
            mat.emissiveIntensity = isHovered ? 0.55 : 0.1;
          }
          beacon.scale.setScalar(isActive ? (isHovered ? 1.32 : 1.08) : isHovered ? 1.15 : 0.78);
        });

        node.rings.forEach((ring) => {
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.color.copy(
            isActive ? (isTopLayer ? _colorSky : _colorAmber) : _colorInactive
          );
          mat.opacity = isActive ? (isHovered ? 0.95 : 0.75) : isHovered ? 0.55 : 0.25;
          ring.scale.setScalar(pulseScale);
        });
      });
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (cameraAnimatingRef.current) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCamPos.x,
            7,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCamPos.y,
            7,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCamPos.z,
            7,
            delta
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetCtrlPos.x,
            7,
            delta
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetCtrlPos.y,
            7,
            delta
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetCtrlPos.z,
            7,
            delta
          );

          if (
            camera.position.distanceTo(_targetCamPos) < 0.015 &&
            controls.target.distanceTo(_targetCtrlPos) < 0.015
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetCtrlPos);
            cameraAnimatingRef.current = false;
          } else {
            renderDirty = true;
          }
        }

        const dampingNeedsMore = controls.update();
        if (controls.enableDamping && dampingNeedsMore) {
          renderDirty = true;
        }

        syncPulseMaterials(now / 1000);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      cameraAnimatingRef.current = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // Raycasting pointer interactions (throttled hover + click vs drag detection)
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverRaycast = 0;

    const updateRayPointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverRaycast < 45) return;
      lastHoverRaycast = now;

      updateRayPointer(e);
      raycaster.setFromCamera(_rayPointer, camera);
      const hits = raycaster.intersectObjects(mannequin.allColliders, false);
      const hitId = (hits[0]?.object.userData.pulsePointId as PulsePointId | undefined) ?? null;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      setHoveredPointId((prev) => (prev === hitId ? prev : hitId));
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return;

      updateRayPointer(e);
      raycaster.setFromCamera(_rayPointer, camera);
      const hits = raycaster.intersectObjects(mannequin.allColliders, false);
      const hitId = hits[0]?.object.userData.pulsePointId as PulsePointId | undefined;
      if (hitId) {
        togglePoint(hitId);
      }
    };

    const onPointerLeave = () => {
      setHoveredPointId(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D-weergave tijdelijk gepauzeerd door GPU-context.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(240, Math.round(entry.contentRect.width));
      const h = Math.max(260, Math.round(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      mannequin.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const hoveredPointMeta = hoveredPointId
    ? PULSE_POINTS.find((p) => p.id === hoveredPointId) ?? null
    : null;

  return (
    <section className="studio-panel rounded-3xl p-5 flex flex-col gap-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D7E2EA]/16">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
            Interactieve 3D Mannequin · Pulspunten &amp; Dosering
          </div>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] flex items-center gap-2 mt-0.5">
            <Droplets className="w-4 h-4 text-[#BBCCD7] shrink-0" />
            <span>SprayProtocolHUD</span>
          </h2>
        </div>

        {/* Setting selector */}
        <div className="flex items-center p-0.5 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20 shrink-0">
          {(
            [
              { key: 'kantoor', label: 'Kantoor' },
              { key: 'dagelijks', label: 'Dagelijks' },
              { key: 'avond', label: 'Avond' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSetting(item.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap shrink-0 ${
                setting === item.key
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Mannequin Viewport + Compact Bottom Dock */}
      <div className="relative h-[300px] w-full rounded-2xl overflow-hidden border border-[#D7E2EA]/20 bg-[#0C0C0C]">
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#BBCCD7]/75">
            {webglError}
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full" />
        )}

        {/* Top-left subtle pointer hint */}
        <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className="px-3 py-1 rounded-full bg-[#0C0C0C]/92 border border-[#D7E2EA]/22 text-[#D7E2EA]">
            {hoveredPointMeta
              ? `${hoveredPointMeta.label} (${hoveredPointMeta.englishLabel}) — klik om te schakelen`
              : 'Klik op oplichtende pulspunten of sleep om te draaien'}
          </span>
        </div>

        {/* Unified bottom camera dock (no backdrop-filter over WebGL) */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 p-1 rounded-full bg-[#0C0C0C]/95 border border-[#D7E2EA]/25 shadow-lg">
          {(Object.keys(CAMERA_PRESETS) as CameraViewKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => focusCamera(key)}
              className="px-3 py-1 rounded-full text-[11px] font-mono text-[#BBCCD7] hover:text-[#0C0C0C] hover:bg-[#D7E2EA] transition whitespace-nowrap shrink-0"
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => focusCamera('front')}
            aria-label="Camera resetten"
            className="p-1.5 rounded-full text-[#BBCCD7] hover:text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pulse Point Toggle Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PULSE_POINTS.map((point) => {
          const active = selectedPoints.includes(point.id);
          const alloc = calculation.allocations.find((a) => a.point.id === point.id);
          const isTopLayer = alloc?.assignedRole === 'Laag 2 (Toplaag)';
          return (
            <button
              key={point.id}
              type="button"
              onClick={() => togglePoint(point.id)}
              onMouseEnter={() => setHoveredPointId(point.id)}
              onMouseLeave={() => setHoveredPointId(null)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                active
                  ? isTopLayer
                    ? 'bg-sky-400/20 border-sky-300/70 text-sky-100'
                    : 'bg-white border-white text-[#0C0C0C] font-semibold'
                  : 'bg-[#0C0C0C] border-[#D7E2EA]/20 text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <span>{point.label}</span>
              {active && alloc && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isTopLayer ? 'text-sky-200' : 'text-[#0C0C0C]/75'
                  }`}
                >
                  {alloc.sprays}×
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Calculated Spray & Longevity Metrics */}
      <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-4 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#646973]">
              Aanbevolen sprays
            </div>
            <div className="text-lg font-bold font-mono text-[#D7E2EA] tabular-nums mt-0.5">
              {calculation.recommendedTotalSprays} sprays
            </div>
            {partner && calculation.recommendedTotalSprays > 0 && (
              <div className="text-[10px] font-mono text-[#BBCCD7]/75 tabular-nums">
                {calculation.baseSprays}× basis · {calculation.partnerSprays}× partner
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#646973]">
              Verwachte duur
            </div>
            <div className="text-lg font-bold font-mono text-[#D7E2EA] tabular-nums mt-0.5 flex items-center justify-center sm:justify-start gap-1">
              <Clock className="w-3.5 h-3.5 text-[#BBCCD7] shrink-0" />
              <span>
                {calculation.effectiveLongevityHours > 0
                  ? `${calculation.effectiveLongevityHours} uur`
                  : '—'}
              </span>
            </div>
            <div className="text-[10px] font-mono text-[#646973]">
              {calculation.standard.code} · {calculation.standard.oilRange}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#646973]">
              Projectieprofiel
            </div>
            <div className="text-lg font-bold font-mono text-[#D7E2EA] mt-0.5 flex items-center justify-center sm:justify-start gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#BBCCD7] shrink-0" />
              <span>{calculation.projectionLevel}</span>
            </div>
            <div className="text-[10px] font-mono text-[#646973] truncate">
              {bottle.heaviness !== null ? `Zwaarte ${bottle.heaviness}/10` : 'Zwaarte onbekend'}
            </div>
          </div>
        </div>

        <div className="text-[11px] font-mono text-[#BBCCD7]/75 pt-2.5 border-t border-[#D7E2EA]/14">
          Basis: {calculation.longevitySourceLabel}
        </div>

        {/* Per-pulse-point breakdown */}
        {calculation.allocations.length > 0 && (
          <div className="divide-y divide-[#D7E2EA]/12 text-xs">
            {calculation.allocations.map((alloc) => (
              <div
                key={alloc.point.id}
                className="py-2 first:pt-1 last:pb-0 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#D7E2EA]">
                    {alloc.point.label}{' '}
                    <span className="text-[11px] font-mono text-[#BBCCD7]/75">
                      — {alloc.assignedFragranceName}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#646973] truncate">
                    {alloc.point.anatomyHint}
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono">
                  <div className="text-[#D7E2EA] font-semibold tabular-nums">
                    {alloc.sprays} {alloc.sprays === 1 ? 'spray' : 'sprays'}
                  </div>
                  {alloc.assignedRole !== 'Enkel' && (
                    <div
                      className={`text-[10px] ${
                        alloc.assignedRole === 'Laag 2 (Toplaag)'
                          ? 'text-sky-300'
                          : 'text-[#BBCCD7]'
                      }`}
                    >
                      {alloc.assignedRole}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {calculation.cautionNote && (
          <div className="flex items-start gap-2 text-[11px] text-[#D7E2EA] bg-[#141414] border border-[#D7E2EA]/20 rounded-xl p-2.5">
            <Info className="w-3.5 h-3.5 text-[#BBCCD7] shrink-0 mt-0.5" />
            <span>{calculation.cautionNote}</span>
          </div>
        )}
      </div>
    </section>
  );
};
