import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { Fragrance, SprayZoneAllocation, SprayZoneId } from '../types/fragrance';
import { AmbientEnvironmentKey } from '../data/middleEastLayeringSystem';
import {
  DEFAULT_SPRAY_ZONE_ALLOCATION,
  SPRAY_ZONES_META,
  evaluateAnatomicalZoneSprays,
  evaluateThermalBodyMapping,
} from '../data/olfactoryEngineering';

interface ThermalZoneBodyMap3DProps {
  baseBottle: Fragrance;
  topBottle: Fragrance;
  environment: AmbientEnvironmentKey;
  ambientTempC: number;
  onChangeAmbientTemp: (tempC: number) => void;
  onApplyRecommendedSprays: (baseSprays: number, topSprays: number) => void;
  zoneAllocation?: SprayZoneAllocation;
  onChangeZoneAllocation?: (next: SprayZoneAllocation) => void;
}

const _pointerTilt = new THREE.Vector2();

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

export const ThermalZoneBodyMap3D: React.FC<ThermalZoneBodyMap3DProps> = ({
  baseBottle,
  topBottle,
  environment,
  ambientTempC,
  onChangeAmbientTemp,
  onApplyRecommendedSprays,
  zoneAllocation: externalAllocation,
  onChangeZoneAllocation,
}) => {
  const [focusedLayer, setFocusedLayer] = useState<'all' | 'base_anchor' | 'top_lift'>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<SprayZoneId>('chest');
  const [localAllocation, setLocalAllocation] = useState<SprayZoneAllocation>(
    DEFAULT_SPRAY_ZONE_ALLOCATION
  );
  const [viewMode, setViewMode] = useState<'interactive_map' | 'thermal_3d'>('interactive_map');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const allocation = externalAllocation ?? localAllocation;

  const updateAllocation = (next: SprayZoneAllocation) => {
    if (onChangeZoneAllocation) {
      onChangeZoneAllocation(next);
    } else {
      setLocalAllocation(next);
    }
    const totals = SPRAY_ZONES_META.reduce(
      (acc, z) => ({
        base: acc.base + next[z.id].baseSprays,
        top: acc.top + next[z.id].topSprays,
      }),
      { base: 0, top: 0 }
    );
    onApplyRecommendedSprays(Math.max(1, totals.base), Math.max(1, totals.top));
  };

  const adjustZoneSpray = (zoneId: SprayZoneId, kind: 'baseSprays' | 'topSprays', delta: number) => {
    const cur = allocation[zoneId];
    const nextVal = Math.max(0, Math.min(4, cur[kind] + delta));
    const next: SprayZoneAllocation = {
      ...allocation,
      [zoneId]: {
        ...cur,
        [kind]: nextVal,
      },
    };
    updateAllocation(next);
  };

  const thermal = useMemo(
    () => evaluateThermalBodyMapping(baseBottle, topBottle, ambientTempC, environment),
    [baseBottle, topBottle, ambientTempC, environment]
  );

  const zoneEval = useMemo(
    () => evaluateAnatomicalZoneSprays(allocation, baseBottle, topBottle, ambientTempC),
    [allocation, baseBottle, topBottle, ambientTempC]
  );

  const selectedZoneMeta =
    SPRAY_ZONES_META.find((z) => z.id === selectedZoneId) || SPRAY_ZONES_META[0];
  const selectedZoneCounts = allocation[selectedZoneMeta.id];

  const mountRef = useRef<HTMLDivElement | null>(null);
  const focusedLayerRef = useRef(focusedLayer);
  focusedLayerRef.current = focusedLayer;
  const ambientTempRef = useRef(ambientTempC);
  ambientTempRef.current = ambientTempC;

  useEffect(() => {
    if (viewMode !== 'thermal_3d') return;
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
    scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0, 1.08, 3.35);
    camera.lookAt(0, 0.96, 0);

    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x040f20, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    keyLight.position.set(2.2, 3.0, 2.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-2.0, 2.2, -2.5);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const bustGroup = new THREE.Group();
    scene.add(bustGroup);

    const torsoPts = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.36, 0.1),
      new THREE.Vector2(0.34, 0.42),
      new THREE.Vector2(0.45, 0.78),
      new THREE.Vector2(0.54, 1.06),
      new THREE.Vector2(0.46, 1.24),
      new THREE.Vector2(0.18, 1.33),
      new THREE.Vector2(0.16, 1.56),
      new THREE.Vector2(0.14, 1.65),
      new THREE.Vector2(0.0, 1.66),
    ];
    const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 28));
    torsoGeo.scale(1.0, 1.0, 0.56);

    const obsidianBustMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0x0b1f3d),
        metalness: 0.28,
        roughness: 0.52,
        clearcoat: 0.35,
        transparent: true,
        opacity: 0.86,
      })
    );
    bustGroup.add(new THREE.Mesh(torsoGeo, obsidianBustMat));

    const wireGeo = track(new THREE.EdgesGeometry(torsoGeo, 18));
    const wireMat = track(
      new THREE.LineBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.32,
      })
    );
    const torsoWire = new THREE.LineSegments(wireGeo, wireMat);
    torsoWire.scale.setScalar(1.003);
    bustGroup.add(torsoWire);

    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.02, 0.25),
      new THREE.Vector3(-0.22, 1.28, 0.14),
      new THREE.Vector3(-0.16, 1.44, -0.14),
      new THREE.Vector3(0, 1.47, -0.19),
      new THREE.Vector3(0.16, 1.44, -0.14),
      new THREE.Vector3(0.22, 1.28, 0.14),
      new THREE.Vector3(0.24, 1.02, 0.25),
    ]);
    const collarTubeGeo = track(new THREE.TubeGeometry(collarCurve, 40, 0.015, 8, false));
    const collarMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xcfd8e3,
        metalness: 0.8,
        roughness: 0.25,
      })
    );
    bustGroup.add(new THREE.Mesh(collarTubeGeo, collarMat));

    const baseZoneMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#d4af37'),
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0.85,
        roughness: 0.2,
        transparent: true,
        opacity: 0.92,
      })
    );
    const baseAuraMat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#f59e0b'),
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const sternumBeacon = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.058, 16, 16)),
      baseZoneMat
    );
    sternumBeacon.position.set(0, 0.98, 0.28);
    bustGroup.add(sternumBeacon);

    const sternumRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.14, 0.012, 10, 32)),
      baseAuraMat
    );
    sternumRing.position.set(0, 0.98, 0.27);
    bustGroup.add(sternumRing);

    const topZoneMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#38bdf8'),
        emissive: new THREE.Color('#38bdf8'),
        emissiveIntensity: 0.9,
        roughness: 0.18,
        transparent: true,
        opacity: 0.92,
      })
    );
    const topAuraMat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38bdf8'),
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const neckLeft = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 14, 14)), topZoneMat);
    neckLeft.position.set(-0.17, 1.44, 0.04);
    bustGroup.add(neckLeft);

    const neckRight = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 14, 14)), topZoneMat);
    neckRight.position.set(0.17, 1.44, 0.04);
    bustGroup.add(neckRight);

    const airflowHalo = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.27, 0.011, 10, 42)),
      topAuraMat
    );
    airflowHalo.rotation.x = Math.PI / 2;
    airflowHalo.position.set(0, 1.44, -0.02);
    bustGroup.add(airflowHalo);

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

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _pointerTilt.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
    };
    const onPointerLeave = () => {
      _pointerTilt.set(0, 0);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => setWebglUnavailable(false);

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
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

      const targetRotY = _pointerTilt.x * 0.45 + Math.sin(elapsed * 0.4) * 0.14;
      const targetRotX = -_pointerTilt.y * 0.12;
      bustGroup.rotation.y = THREE.MathUtils.damp(bustGroup.rotation.y, targetRotY, 5, delta);
      bustGroup.rotation.x = THREE.MathUtils.damp(bustGroup.rotation.x, targetRotX, 5, delta);

      const focus = focusedLayerRef.current;
      const baseAlpha = focus === 'top_lift' ? 0.22 : 0.95;
      const topAlpha = focus === 'base_anchor' ? 0.22 : 0.95;

      const tempNorm = THREE.MathUtils.clamp((ambientTempRef.current + 5) / 35, 0, 1);
      const basePulse = 1 + Math.sin(elapsed * (2.2 + tempNorm * 1.4)) * 0.14;
      const topPulse = 1 + Math.cos(elapsed * 2.6) * 0.14;

      sternumRing.scale.setScalar(basePulse * (0.95 + (1 - tempNorm) * 0.16));
      airflowHalo.scale.setScalar(topPulse * (0.96 + tempNorm * 0.14));

      baseZoneMat.opacity = THREE.MathUtils.damp(baseZoneMat.opacity, baseAlpha, 8, delta);
      baseAuraMat.opacity = THREE.MathUtils.damp(baseAuraMat.opacity, baseAlpha * 0.34, 8, delta);
      topZoneMat.opacity = THREE.MathUtils.damp(topZoneMat.opacity, topAlpha, 8, delta);
      topAuraMat.opacity = THREE.MathUtils.damp(topAuraMat.opacity, topAlpha * 0.34, 8, delta);

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [viewMode]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd] flex items-center gap-1.5">
            <Thermometer className="w-3.5 h-3.5" />
            <span>Anatomical Spray-Zone Body Map &amp; Thermal Model</span>
          </span>
          <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-1">
            Pulse-Point Placement vs. Luchtstroom
          </h3>
          <p className="text-xs text-[#cfd8e3]/75 mt-1">
            Klik een zone (Borst, Sleutelbeen, Hals, Nek of Polsen) om exacte Base- &amp; Top-Lift sprays toe te wijzen.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg optical-well gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('interactive_map')}
            className={`px-2.5 py-1.5 rounded-md text-[11px] font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'interactive_map'
                ? 'bg-white text-[#080C16] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            Spray Zone Map
          </button>
          <button
            type="button"
            onClick={() => setViewMode('thermal_3d')}
            className={`px-2.5 py-1.5 rounded-md text-[11px] font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              viewMode === 'thermal_3d'
                ? 'bg-white text-[#080C16] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            3D Thermal Torso
          </button>
        </div>
      </div>

      {/* Main Split: Clickable Body Map / 3D Torso + Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left 6 cols: Interactive Body Silhouette or 3D Viewport */}
        <div className="md:col-span-6 optical-well rounded-2xl relative min-h-[320px] overflow-hidden flex flex-col justify-between">
          {viewMode === 'interactive_map' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-4 relative">
              {/* Clickable SVG Silhouette */}
              <svg
                viewBox="0 0 220 245"
                className="w-full max-w-[240px] h-[255px]"
                role="img"
                aria-label="Interactieve anatomische spray-zones"
              >
                <defs>
                  <radialGradient id="chestHeatGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle Torso & Head Silhouette */}
                <path
                  d="M110 18 C97 18 88 28 88 41 C88 53 95 61 101 64 L98 76 L62 88 C50 92 43 102 41 116 L33 198 L54 201 L63 132 L68 232 L152 232 L157 132 L166 201 L187 198 L179 116 C177 102 170 92 158 88 L122 76 L119 64 C125 61 132 53 132 41 C132 28 123 18 110 18 Z"
                  fill="rgba(13, 25, 48, 0.72)"
                  stroke="rgba(186, 230, 253, 0.25)"
                  strokeWidth="1.35"
                />
                {/* Collar & Sternum architectural lines */}
                <path
                  d="M84 82 Q110 98 136 82"
                  fill="none"
                  stroke="rgba(212, 175, 55, 0.3)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx="110" cy="128" r="32" fill="url(#chestHeatGrad)" />

                {/* Interactive Zone Pins */}
                {SPRAY_ZONES_META.map((zone) => {
                  const counts = allocation[zone.id];
                  const sum = counts.baseSprays + counts.topSprays;
                  const isSelected = zone.id === selectedZoneId;
                  const color =
                    counts.baseSprays > 0 && counts.topSprays === 0
                      ? '#D4AF37'
                      : counts.topSprays > 0 && counts.baseSprays === 0
                      ? '#38BDF8'
                      : sum > 0
                      ? '#F8FAFC'
                      : zone.thermalRole === 'base_anchor'
                      ? '#D4AF37'
                      : '#38BDF8';

                  return (
                    <g
                      key={zone.id}
                      onClick={() => setSelectedZoneId(zone.id)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle
                          cx={zone.svgCoords.x}
                          cy={zone.svgCoords.y}
                          r={18}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.2"
                          strokeDasharray="3 2"
                          opacity={0.75}
                        />
                      )}
                      <circle
                        cx={zone.svgCoords.x}
                        cy={zone.svgCoords.y}
                        r={sum > 0 ? 11.5 : 8.5}
                        fill={sum > 0 ? color : 'rgba(8, 12, 22, 0.9)'}
                        stroke={color}
                        strokeWidth={isSelected ? 2.2 : 1.5}
                      />
                      <text
                        x={zone.svgCoords.x}
                        y={zone.svgCoords.y + 3.5}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        fill={sum > 0 ? '#080C16' : '#E2E8F0'}
                      >
                        {sum > 0 ? sum : '+'}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Quick Zone Pills Below Silhouette */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
                {SPRAY_ZONES_META.map((z) => {
                  const c = allocation[z.id];
                  const active = z.id === selectedZoneId;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setSelectedZoneId(z.id)}
                      className={`px-2 py-1 rounded-md text-[10px] font-mono transition cursor-pointer ${
                        active
                          ? 'bg-white text-[#080C16] font-semibold'
                          : 'bg-white/[0.04] text-[#cfd8e3]/75 hover:text-white'
                      }`}
                    >
                      {z.englishLabel} ({c.baseSprays + c.topSprays}×)
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="px-3 pt-2.5 flex items-center justify-between">
                <div className="inline-flex items-center gap-1 bg-white/[0.04] rounded-md p-0.5">
                  {[
                    { key: 'all', label: 'Beide' },
                    { key: 'base_anchor', label: 'Base' },
                    { key: 'top_lift', label: 'Top' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFocusedLayer(tab.key as typeof focusedLayer)}
                      className={`px-2 py-1 rounded text-[10px] font-mono cursor-pointer ${
                        focusedLayer === tab.key
                          ? 'bg-white text-[#080C16] font-semibold'
                          : 'text-[#cfd8e3]/75'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              {!webglUnavailable ? (
                <div ref={mountRef} className="w-full h-[270px]" />
              ) : (
                <div className="h-[270px] flex items-center justify-center text-xs font-mono text-[#cfd8e3]/70 px-4 text-center">
                  3D Thermisch Torso Model · Borstbeen ({thermal.recommendedBaseSprays}×) · Hals/Kraag ({thermal.recommendedTopSprays}×)
                </div>
              )}
            </>
          )}

          {/* Legend */}
          <div className="pointer-events-none px-4 pb-3 pt-2 flex items-center justify-between text-[10px] font-mono border-t border-white/8 bg-[#030a16]/75">
            <span className="text-[#f4d97c] flex items-center gap-1.5">
              <Flame className="w-3 h-3" />
              Base: {zoneEval.totalBaseSprays}×
            </span>
            <span className="text-white tabular-nums">
              Sillage: {zoneEval.sillageRadiusMeters.toFixed(2)}m
            </span>
            <span className="text-[#bae6fd] flex items-center gap-1.5">
              <Wind className="w-3 h-3" />
              Lift: {zoneEval.totalTopSprays}×
            </span>
          </div>
        </div>

        {/* Right 6 cols: Selected Zone Controller + Ambient Temp Slider */}
        <div className="md:col-span-6 flex flex-col justify-between gap-3.5">
          {/* Selected Zone Spray Allocator */}
          <div className="optical-well rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#BAE6FD]">
                  Geselecteerde Zone · {selectedZoneMeta.evaporationSpeed}
                </span>
                <h4 className="text-base font-semibold text-white mt-0.5">
                  {selectedZoneMeta.label}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => updateAllocation(DEFAULT_SPRAY_ZONE_ALLOCATION)}
                className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/10 text-[10px] font-mono text-[#cfd8e3] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
            <p className="text-xs text-[#cfd8e3]/75 leading-relaxed">
              {selectedZoneMeta.thermalHint}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {/* Base Sprays on this Zone */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-mono uppercase text-[#f4d97c]">
                    Base Anchor
                  </div>
                  <div className="text-xs text-white truncate max-w-[110px]">
                    {baseBottle.name}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Minder base sprays op zone"
                    onClick={() => adjustZoneSpray(selectedZoneMeta.id, 'baseSprays', -1)}
                    className="w-6 h-6 rounded bg-white/5 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-mono font-semibold text-white tabular-nums">
                    {selectedZoneCounts.baseSprays}
                  </span>
                  <button
                    type="button"
                    aria-label="Meer base sprays op zone"
                    onClick={() => adjustZoneSpray(selectedZoneMeta.id, 'baseSprays', 1)}
                    className="w-6 h-6 rounded bg-white/5 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Top-Lift Sprays on this Zone */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-mono uppercase text-[#BAE6FD]">
                    Top-Lift
                  </div>
                  <div className="text-xs text-white truncate max-w-[110px]">
                    {topBottle.name}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Minder top sprays op zone"
                    onClick={() => adjustZoneSpray(selectedZoneMeta.id, 'topSprays', -1)}
                    className="w-6 h-6 rounded bg-white/5 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-mono font-semibold text-white tabular-nums">
                    {selectedZoneCounts.topSprays}
                  </span>
                  <button
                    type="button"
                    aria-label="Meer top sprays op zone"
                    onClick={() => adjustZoneSpray(selectedZoneMeta.id, 'topSprays', 1)}
                    className="w-6 h-6 rounded bg-white/5 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Ambient Temp Slider */}
          <div className="optical-well rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#cfd8e3]/80">Omgevingstemperatuur</span>
              <span className="text-white font-semibold tabular-nums">
                {ambientTempC}°C · {thermal.climateCategory.split('·')[0]}
              </span>
            </div>
            <input
              type="range"
              min={-5}
              max={28}
              step={1}
              value={ambientTempC}
              aria-label="Omgevingstemperatuur in graden Celsius"
              onChange={(e) => onChangeAmbientTemp(Number(e.target.value))}
              className="optical-range w-full"
            />
            <div className="flex items-center justify-between text-[10px] font-mono text-[#cfd8e3]/55">
              <span>-5°C Winterwind</span>
              <span>12°C Overgang</span>
              <span>28°C Binnen / Warm</span>
            </div>
          </div>

          {/* Real-time Sillage & Cloying Risk Alert */}
          <div
            className={`rounded-2xl p-3.5 border text-xs leading-relaxed ${
              zoneEval.cloyingRiskLevel === 'Hoog'
                ? 'bg-red-950/35 border-red-400/35 text-red-100'
                : zoneEval.cloyingRiskLevel === 'Matig'
                ? 'bg-amber-950/35 border-amber-400/30 text-amber-100'
                : 'optical-well border-emerald-400/20 text-[#cfd8e3]/90'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Cloying-Risico: {zoneEval.cloyingRiskLevel}</span>
              </span>
              <span className="tabular-nums text-white">
                {zoneEval.totalSprays} sprays · {zoneEval.sillageRadiusMeters.toFixed(2)}m sillage
              </span>
            </div>
            <p className="text-[11px] opacity-90">
              {zoneEval.cloyingRiskAlert || zoneEval.placementSummary}
            </p>
          </div>
        </div>
      </div>

      {/* Thermal Advisory & Quick Sync */}
      <div className="optical-well rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#cfd8e3]/85 leading-relaxed">
          {thermal.thermalAdvisory}
        </p>
        <button
          type="button"
          onClick={() =>
            onApplyRecommendedSprays(
              thermal.recommendedBaseSprays,
              thermal.recommendedTopSprays
            )
          }
          className="px-3.5 py-2 rounded-lg bg-white text-[#080C16] text-[11px] font-mono font-semibold uppercase tracking-wider hover:bg-[#d7e2ea] transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pas {thermal.recommendedBaseSprays}:{thermal.recommendedTopSprays} Thermisch Advies Toe
        </button>
      </div>
    </div>
  );
};
