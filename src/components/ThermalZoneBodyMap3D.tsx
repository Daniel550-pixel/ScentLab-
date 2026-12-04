import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Flame, Thermometer, Wind } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { AmbientEnvironmentKey } from '../data/middleEastLayeringSystem';
import { evaluateThermalBodyMapping } from '../data/olfactoryEngineering';

interface ThermalZoneBodyMap3DProps {
  baseBottle: Fragrance;
  topBottle: Fragrance;
  environment: AmbientEnvironmentKey;
  ambientTempC: number;
  onChangeAmbientTemp: (tempC: number) => void;
  onApplyRecommendedSprays: (baseSprays: number, topSprays: number) => void;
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
}) => {
  const [focusedLayer, setFocusedLayer] = useState<'all' | 'base_anchor' | 'top_lift'>('all');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const thermal = useMemo(
    () => evaluateThermalBodyMapping(baseBottle, topBottle, ambientTempC, environment),
    [baseBottle, topBottle, ambientTempC, environment]
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const focusedLayerRef = useRef(focusedLayer);
  focusedLayerRef.current = focusedLayer;
  const ambientTempRef = useRef(ambientTempC);
  ambientTempRef.current = ambientTempC;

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

    // 1. Architectural Torso Core (Lathe silhouette scaled slightly in Z for natural chest anatomy)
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
    const torsoMesh = new THREE.Mesh(torsoGeo, obsidianBustMat);
    bustGroup.add(torsoMesh);

    // Architectural Wireframe Ribs over Torso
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

    // 2. Sculpted Collar / Outerwear Lapel Wireframe Arc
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
    const collarMesh = new THREE.Mesh(collarTubeGeo, collarMat);
    bustGroup.add(collarMesh);

    // Ground Pedestal Disc
    const plinthGeo = track(new THREE.CylinderGeometry(0.62, 0.68, 0.05, 36));
    const plinthMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x061326,
        metalness: 0.6,
        roughness: 0.35,
      })
    );
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.04;
    bustGroup.add(plinth);

    // 3. Base-Heavy Thermal Pulse Zones (Chest / Sternum Under-Clothing — Amber Gold)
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

    const clavicleLeft = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.036, 12, 12)),
      baseZoneMat
    );
    clavicleLeft.position.set(-0.21, 1.15, 0.21);
    bustGroup.add(clavicleLeft);

    const clavicleRight = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.036, 12, 12)),
      baseZoneMat
    );
    clavicleRight.position.set(0.21, 1.15, 0.21);
    bustGroup.add(clavicleRight);

    // 4. Top-Lift Open-Airflow Zones (Neck Sides, Back of Neck, Outerwear Collar — Cyan)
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

    const neckLeft = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.042, 14, 14)),
      topZoneMat
    );
    neckLeft.position.set(-0.17, 1.44, 0.04);
    bustGroup.add(neckLeft);

    const neckRight = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.042, 14, 14)),
      topZoneMat
    );
    neckRight.position.set(0.17, 1.44, 0.04);
    bustGroup.add(neckRight);

    const neckBack = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.044, 14, 14)),
      topZoneMat
    );
    neckBack.position.set(0, 1.46, -0.16);
    bustGroup.add(neckBack);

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

      // Ambient temp gently modulates thermal pulse cadence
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
  }, []);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Layer Isolation Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd] flex items-center gap-1.5">
            <Thermometer className="w-3.5 h-3.5" />
            <span>02. 3D Thermal Zone Body-Mapping</span>
          </span>
          <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-1">
            Pulse-Point vs. Luchtstroom Topografie
          </h3>
          <p className="text-xs text-[#cfd8e3]/75 mt-1">
            Base Anchors ankeren op lichaamswarmte onder kleding; Top-Lifts openen via nek- en kraag-luchtstromen.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg optical-well gap-1 shrink-0">
          {[
            { key: 'all', label: 'Beide Lagen' },
            { key: 'base_anchor', label: 'Base Zones' },
            { key: 'top_lift', label: 'Top-Lift Zones' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFocusedLayer(tab.key as typeof focusedLayer)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
                focusedLayer === tab.key
                  ? 'bg-white text-[#051326] font-semibold'
                  : 'text-[#cfd8e3]/75 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Wireframe Torso Viewport + Zone Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left 6 cols: Three.js Wireframe Torso Viewport */}
        <div className="md:col-span-6 optical-well rounded-2xl relative min-h-[300px] overflow-hidden flex flex-col justify-between">
          {!webglUnavailable ? (
            <div ref={mountRef} className="w-full h-[300px]" />
          ) : (
            <div className="h-[300px] flex items-center justify-center text-xs font-mono text-[#cfd8e3]/70 px-4 text-center">
              3D Thermisch Torso Model · Borstbeen ({thermal.recommendedBaseSprays}×) · Hals/Kraag ({thermal.recommendedTopSprays}×)
            </div>
          )}

          {/* Subtle Corner Legend */}
          <div className="pointer-events-none px-4 pb-3 pt-1 flex items-center justify-between text-[10px] font-mono border-t border-white/8 bg-[#030a16]/75">
            <span className="text-[#f4d97c] flex items-center gap-1.5">
              <Flame className="w-3 h-3" />
              Warmte-zone · Borstbeen
            </span>
            <span className="text-[#bae6fd] flex items-center gap-1.5">
              <Wind className="w-3 h-3" />
              Luchtstroom · Hals & Kraag
            </span>
          </div>
        </div>

        {/* Right 6 cols: Ambient Temp Scrubber + Spray Zones */}
        <div className="md:col-span-6 flex flex-col justify-between gap-4">
          <div className="optical-well rounded-2xl p-4 flex flex-col gap-2.5">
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

          <div className="space-y-2.5">
            {thermal.pulseZones.map((zone) => {
              const isBase = zone.role === 'base_anchor';
              return (
                <div
                  key={zone.zoneName}
                  className="optical-well rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3"
                >
                  <div>
                    <div
                      className={`text-[11px] font-mono font-semibold ${
                        isBase ? 'text-[#f4d97c]' : 'text-[#bae6fd]'
                      }`}
                    >
                      {zone.zoneName}
                    </div>
                    <p className="text-[11px] text-[#cfd8e3]/75 mt-0.5 leading-snug">
                      {zone.rationale}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-white tabular-nums shrink-0 pt-0.5">
                    {zone.sprayCount}×
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Advisory + Sync Button */}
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
          className="px-3.5 py-2 rounded-lg bg-white text-[#051326] text-[11px] font-mono font-semibold uppercase tracking-wider hover:bg-[#d7e2ea] transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pas {thermal.recommendedBaseSprays}:{thermal.recommendedTopSprays} Ratio Toe
        </button>
      </div>
    </div>
  );
};
