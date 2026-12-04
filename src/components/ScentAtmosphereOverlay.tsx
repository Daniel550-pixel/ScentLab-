import React, { useEffect, useMemo, useRef } from 'react';
import { Fragrance } from '../types/fragrance';
import { resolveBottleVisualPalette } from '../utils/perfumeLines';

export interface ScentAtmosphereOverlayProps {
  bottle: Fragrance;
  partnerBottle?: Fragrance | null;
  enabled?: boolean;
  /** 'single' centers plume behind 1 bottle; 'dual' emits left (bottle) + right (partnerBottle) plumes */
  layout?: 'single' | 'dual';
  /** Vertical origin fraction (0 = top, 1 = bottom). Default ~0.58 around bottle waist/atomizer */
  originY?: number;
  /** Trigger an extra atomization mist burst when incremented (e.g. user action or perfume change) */
  burstKey?: string | number;
  /** Optional intensity multiplier (e.g. 0.4–1.3) */
  intensity?: number;
  className?: string;
}

interface VaporParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  growthRate: number;
  rotation: number;
  spin: number;
  age: number;
  maxAge: number;
  mass: number;
  alphaMax: number;
  spriteIdx: number;
}

interface PhysicsProfile {
  buoyancy: number;
  curlStrength: number;
  curlScale: number;
  drag: number;
  spreadX: number;
  targetCount: number;
  minRadius: number;
  maxRadius: number;
  diffusionRate: number;
  alphaScale: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 200;
    const g = parseInt(clean[1] + clean[1], 16) || 180;
    const b = parseInt(clean[2] + clean[2], 16) || 150;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [212, 175, 55];
}

function createVaporSprite(
  rgb: [number, number, number],
  wispOffsetX: number,
  wispOffsetY: number
): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const [r, g, b] = rgb;
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Primary soft volumetric core
  const grad1 = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
  grad1.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.55)`);
  grad1.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.26)`);
  grad1.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.08)`);
  grad1.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad1;
  ctx.fillRect(0, 0, size, size);

  // Asymmetric organic vapor lobe for non-uniform smoke/mist silhouette
  const lx = cx + wispOffsetX * size * 0.14;
  const ly = cy + wispOffsetY * size * 0.14;
  const grad2 = ctx.createRadialGradient(lx, ly, 1, lx, ly, size * 0.34);
  grad2.addColorStop(0, `rgba(255, 255, 255, 0.24)`);
  grad2.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.16)`);
  grad2.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad2;
  ctx.fillRect(0, 0, size, size);

  return off;
}

function resolvePhysicsProfile(bottle: Fragrance, intensity: number): PhysicsProfile {
  const heaviness = bottle.heaviness ?? 6;
  const isExtrait = bottle.concentration.toLowerCase().includes('extrait');
  const isFresh = bottle.temp === 'Fris';
  const isDark = bottle.temp === 'Donker';

  const weightFactor = Math.min(1.4, Math.max(0.65, heaviness / 7 + (isExtrait ? 0.15 : 0)));

  return {
    buoyancy: isFresh ? 34 : isDark ? 16 : 24,
    curlStrength: (isDark ? 36 : isFresh ? 26 : 30) * (0.85 + intensity * 0.25),
    curlScale: isFresh ? 0.0095 : 0.0068,
    drag: isDark ? 0.85 : isFresh ? 0.65 : 0.74,
    spreadX: isFresh ? 120 : 95,
    targetCount: Math.round((56 + heaviness * 2.5) * Math.min(1.25, Math.max(0.6, intensity))),
    minRadius: isFresh ? 34 : 44,
    maxRadius: isDark ? 128 : 108,
    diffusionRate: (isFresh ? 16 : 11) * weightFactor,
    alphaScale: Math.min(1.15, Math.max(0.45, intensity * (0.72 + heaviness * 0.03))),
  };
}

/**
 * Divergence-free 2D curl-noise field derived from smooth analytical stream function
 * psi(x, y, t) = sin(kx + t) * cos(ky - 0.7t) + 0.5 * sin(2kx - 1.3t) * cos(2ky + 0.9t)
 */
function sampleCurlVelocity(
  x: number,
  y: number,
  t: number,
  scale: number,
  out: { x: number; y: number }
): void {
  const sx = x * scale;
  const sy = y * scale;
  const eps = 0.04;

  const psi = (px: number, py: number) =>
    Math.sin(px + t * 0.55) * Math.cos(py - t * 0.42) +
    0.52 * Math.sin(px * 1.9 - t * 0.78) * Math.cos(py * 1.7 + t * 0.61);

  const dPsiDy = (psi(sx, sy + eps) - psi(sx, sy - eps)) / (2 * eps);
  const dPsiDx = (psi(sx + eps, sy) - psi(sx - eps, sy)) / (2 * eps);

  out.x = dPsiDy;
  out.y = -dPsiDx;
}

export const ScentAtmosphereOverlay: React.FC<ScentAtmosphereOverlayProps> = ({
  bottle,
  partnerBottle = null,
  enabled = true,
  layout = 'single',
  originY = 0.56,
  burstKey,
  intensity = 1,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<VaporParticle[]>([]);
  const spritesRef = useRef<HTMLCanvasElement[]>([]);
  const pointerRef = useRef<{ x: number; y: number; vx: number; vy: number; active: boolean }>({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    active: false,
  });

  const palette = useMemo(() => resolveBottleVisualPalette(bottle), [bottle]);
  const partnerPalette = useMemo(
    () => (partnerBottle ? resolveBottleVisualPalette(partnerBottle) : null),
    [partnerBottle]
  );

  const physics = useMemo(
    () => resolvePhysicsProfile(bottle, intensity),
    [bottle, intensity]
  );

  const physicsRef = useRef(physics);
  physicsRef.current = physics;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const originYRef = useRef(originY);
  originYRef.current = originY;
  const hasPartnerRef = useRef(Boolean(partnerBottle));
  hasPartnerRef.current = Boolean(partnerBottle);

  // Rebuild cached offscreen vapor sprites whenever fragrance colors change
  useEffect(() => {
    const colors: [number, number, number][] = [
      hexToRgb(palette.primaryGlow),
      hexToRgb(palette.secondaryGlow),
      hexToRgb(palette.tertiaryGlow),
    ];
    if (partnerPalette) {
      colors.push(hexToRgb(partnerPalette.primaryGlow));
      colors.push(hexToRgb(partnerPalette.secondaryGlow));
    }

    spritesRef.current = colors.map((rgb, i) =>
      createVaporSprite(rgb, Math.cos(i * 1.7), Math.sin(i * 2.1))
    );
  }, [palette, partnerPalette]);

  // Spawn an immediate kinetic vapor burst when user selects a perfume or triggers burstKey
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 420;
    const isDual = layout === 'dual' && Boolean(partnerBottle);
    const prof = physicsRef.current;
    const spriteCount = Math.max(1, spritesRef.current.length);

    const burstCount = 34;
    for (let i = 0; i < burstCount; i++) {
      const side = isDual ? (i % 2 === 0 ? 'left' : 'right') : 'center';
      const anchorX =
        side === 'left' ? w * 0.28 : side === 'right' ? w * 0.72 : w * 0.5;
      const anchorY = h * originYRef.current;

      const angle =
        -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.15;
      const speed = 28 + Math.random() * 68;
      const spriteIdx =
        side === 'right' && spriteCount >= 5
          ? 3 + (i % 2)
          : side === 'left'
          ? i % 3
          : i % spriteCount;

      particlesRef.current.push({
        x: anchorX + (Math.random() - 0.5) * 44,
        y: anchorY + (Math.random() - 0.5) * 56,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - prof.buoyancy * 0.45,
        radius: prof.minRadius * (0.7 + Math.random() * 0.65),
        growthRate: prof.diffusionRate * (0.85 + Math.random() * 0.55),
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.45,
        age: 0,
        maxAge: 3.4 + Math.random() * 2.8,
        mass: 0.75 + Math.random() * 0.7,
        alphaMax: (0.24 + Math.random() * 0.22) * prof.alphaScale,
        spriteIdx,
      });
    }

    // Cap total particles to avoid runaway memory if user clicks rapidly
    if (particlesRef.current.length > 150) {
      particlesRef.current.splice(0, particlesRef.current.length - 150);
    }
  }, [bottle.id, partnerBottle?.id, burstKey, enabled, layout, partnerBottle]);

  // Main physics simulation & Canvas 2D render loop
  useEffect(() => {
    if (!enabled) {
      particlesRef.current = [];
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, canvas.clientWidth);
    let height = Math.max(1, canvas.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const syncCanvasSize = () => {
      if (!canvas) return;
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    syncCanvasSize();

    const resizeObserver = new ResizeObserver(syncCanvasSize);
    resizeObserver.observe(canvas);

    // Passive pointer listener on parent stage so aerodynamic wake reacts without stealing WebGL drag/click
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const p = pointerRef.current;
      if (p.active) {
        p.vx = Math.max(-420, Math.min(420, (nx - p.x) * 14));
        p.vy = Math.max(-420, Math.min(420, (ny - p.y) * 14));
      }
      p.x = nx;
      p.y = ny;
      p.active = true;
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.vx = 0;
      pointerRef.current.vy = 0;
    };

    if (parent) {
      parent.addEventListener('pointermove', onPointerMove, { passive: true });
      parent.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    const spawnSteadyParticle = (idxSeed: number, preWarmAgeRatio = 0): VaporParticle => {
      const prof = physicsRef.current;
      const isDual = layoutRef.current === 'dual' && hasPartnerRef.current;
      const side = isDual ? (idxSeed % 2 === 0 ? 'left' : 'right') : 'center';
      const anchorX =
        side === 'left' ? width * 0.28 : side === 'right' ? width * 0.72 : width * 0.5;
      const anchorY = height * originYRef.current;
      const spriteCount = Math.max(1, spritesRef.current.length);
      const spriteIdx =
        side === 'right' && spriteCount >= 5
          ? 3 + (idxSeed % 2)
          : side === 'left'
          ? idxSeed % 3
          : idxSeed % spriteCount;

      const maxAge = 4.2 + Math.random() * 3.6;
      const age = maxAge * preWarmAgeRatio;

      return {
        x: anchorX + (Math.random() - 0.5) * prof.spreadX,
        y: anchorY + (Math.random() - 0.5) * 90 - age * prof.buoyancy * 0.55,
        vx: (Math.random() - 0.5) * 18,
        vy: -prof.buoyancy * (0.35 + Math.random() * 0.45),
        radius: prof.minRadius + Math.random() * 24 + age * prof.diffusionRate * 0.4,
        growthRate: prof.diffusionRate * (0.7 + Math.random() * 0.6),
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.28,
        age,
        maxAge,
        mass: 0.75 + Math.random() * 0.75,
        alphaMax: (0.16 + Math.random() * 0.18) * prof.alphaScale,
        spriteIdx,
      };
    };

    // Pre-warm initial mist cloud so atmosphere is immediately visible behind the bottle
    if (particlesRef.current.length === 0) {
      const count = physicsRef.current.targetCount;
      for (let i = 0; i < count; i++) {
        particlesRef.current.push(spawnSteadyParticle(i, Math.random() * 0.85));
      }
    }

    if (reducedMotion) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      const sprites = spritesRef.current;
      if (sprites.length > 0) {
        for (const p of particlesRef.current) {
          const sprite = sprites[p.spriteIdx % sprites.length];
          if (!sprite) continue;
          ctx.globalAlpha = p.alphaMax * 0.75;
          ctx.drawImage(sprite, p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
        }
      }
      return () => {
        resizeObserver.disconnect();
        if (parent) {
          parent.removeEventListener('pointermove', onPointerMove);
          parent.removeEventListener('pointerleave', onPointerLeave);
        }
      };
    }

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let seedCounter = 0;
    const curlOut = { x: 0, y: 0 };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const prof = physicsRef.current;
      const particles = particlesRef.current;
      const sprites = spritesRef.current;
      const ptr = pointerRef.current;

      // Top up ambient mist to maintain steady atmospheric volume
      while (particles.length < prof.targetCount) {
        seedCounter += 1;
        particles.push(spawnSteadyParticle(seedCounter, 0));
      }

      // Decay pointer velocity smoothly between move events
      ptr.vx *= Math.exp(-8 * dt);
      ptr.vy *= Math.exp(-8 * dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';

      const dragFactor = Math.exp(-prof.drag * dt);
      const isDual = layoutRef.current === 'dual' && hasPartnerRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          if (particles.length > prof.targetCount) {
            particles.splice(i, 1);
          } else {
            seedCounter += 1;
            particles[i] = spawnSteadyParticle(seedCounter, 0);
          }
          continue;
        }

        // 1. Curl-noise eddy turbulence
        sampleCurlVelocity(p.x, p.y, elapsed, prof.curlScale, curlOut);
        p.vx += (curlOut.x * prof.curlStrength * dt) / p.mass;
        p.vy += (curlOut.y * prof.curlStrength * dt) / p.mass;

        // 2. Thermal buoyancy (gentle rising olfactory vapor)
        p.vy -= (prof.buoyancy * dt) / p.mass;

        // 3. Soft restoring breeze toward emitter column so mist cradles the bottle silhouette
        const anchorX = isDual
          ? p.x < width * 0.5
            ? width * 0.28
            : width * 0.72
          : width * 0.5;
        p.vx += ((anchorX - p.x) * 0.14 * dt) / p.mass;

        // 4. Pointer aerodynamic wake & tangential swirl
        if (ptr.active) {
          const dx = p.x - ptr.x;
          const dy = p.y - ptr.y;
          const distSq = dx * dx + dy * dy;
          const influenceR = 165;
          if (distSq < influenceR * influenceR && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / influenceR;
            const wake = falloff * falloff;
            // Wake push from cursor motion + subtle vortex curl around cursor
            p.vx += (ptr.vx * 0.28 * wake + (-dy / dist) * 32 * wake) * dt;
            p.vy += (ptr.vy * 0.28 * wake + (dx / dist) * 32 * wake) * dt;
          }
        }

        // 5. Drag & integrate kinematics
        p.vx *= dragFactor;
        p.vy *= dragFactor;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;
        p.radius = Math.min(prof.maxRadius, p.radius + p.growthRate * dt);

        // 6. Smooth life envelope alpha
        const lifeT = p.age / p.maxAge;
        const fadeIn = lifeT < 0.2 ? lifeT / 0.2 : 1;
        const fadeOut = lifeT > 0.55 ? Math.pow(1 - (lifeT - 0.55) / 0.45, 1.35) : 1;
        const alpha = p.alphaMax * fadeIn * fadeOut;

        if (alpha <= 0.005 || sprites.length === 0) continue;
        const sprite = sprites[p.spriteIdx % sprites.length];
        if (!sprite) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const d = p.radius * 2;
        ctx.drawImage(sprite, -p.radius, -p.radius, d, d);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      if (parent) {
        parent.removeEventListener('pointermove', onPointerMove);
        parent.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
};
