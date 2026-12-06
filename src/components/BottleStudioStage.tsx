import React, { useEffect, useRef, useState } from 'react';
import { CapFinish, FragranceEntity, TelemetryResult } from '../data/globalCatalog';

interface BottleStudioStageProps {
  anchor: FragranceEntity;
  topLift: FragranceEntity;
  telemetry: TelemetryResult;
  compact?: boolean;
}

type StudioLightMode = 'cyan' | 'amber' | 'emerald';

export const BottleStudioStage: React.FC<BottleStudioStageProps> = ({
  anchor,
  topLift,
  telemetry,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotation, setRotation] = useState({ yaw: 0.24, pitch: 0.1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const [studioLight, setStudioLight] = useState<StudioLightMode>('cyan');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let time = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const capColors: Record<CapFinish, [string, string, string]> = {
      silver: ['#F8FAFC', '#94A3B8', '#334155'],
      gold: ['#FEF08A', '#D97706', '#78350F'],
      obsidian: ['#475569', '#1E293B', '#020617'],
      copper: ['#FED7AA', '#C2410C', '#431407'],
      'matte-white': ['#FFFFFF', '#E2E8F0', '#94A3B8'],
    };

    const drawBottle = (
      cx: number,
      cy: number,
      scale: number,
      frag: FragranceEntity,
      roleLabel: string,
      phaseOffset: number
    ) => {
      const yawOffset = Math.sin(rotation.yaw + phaseOffset) * 16;
      const pitchSquash = 1 - Math.abs(rotation.pitch) * 0.16;

      const w =
        (frag.bottleStyle.shape === 'flask-elixir'
          ? 78
          : frag.bottleStyle.shape === 'faceted-royal'
          ? 84
          : 74) * scale;
      const h = (frag.bottleStyle.shape === 'tall-modern' ? 142 : 128) * scale * pitchSquash;
      const bx = cx - w / 2 + yawOffset * 0.4;
      const by = cy - h / 2;

      ctx.save();

      // Floor aura
      const auraGrad = ctx.createRadialGradient(
        cx + yawOffset * 0.4,
        by + h + 16,
        4,
        cx + yawOffset * 0.4,
        by + h + 16,
        w * 1.15
      );
      auraGrad.addColorStop(0, frag.bottleStyle.liquidColor + '55');
      auraGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(cx + yawOffset * 0.4, by + h + 16, w * 1.05, 18 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bottle Body
      const radius =
        frag.bottleStyle.shape === 'flask-elixir'
          ? 24 * scale
          : frag.bottleStyle.shape === 'faceted-royal'
          ? 14 * scale
          : 10 * scale;

      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, radius);

      const isMatteWhite = frag.bottleStyle.capFinish === 'matte-white';
      const glassGrad = ctx.createLinearGradient(bx, by, bx + w, by + h);
      if (isMatteWhite) {
        glassGrad.addColorStop(0, 'rgba(248, 250, 252, 0.92)');
        glassGrad.addColorStop(0.55, 'rgba(226, 232, 240, 0.85)');
        glassGrad.addColorStop(1, 'rgba(148, 163, 184, 0.88)');
      } else {
        glassGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
        glassGrad.addColorStop(0.35, frag.bottleStyle.glassTint + '66');
        glassGrad.addColorStop(0.85, frag.bottleStyle.glassTint + 'AA');
        glassGrad.addColorStop(1, 'rgba(255,255,255,0.18)');
      }

      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = isMatteWhite ? 'rgba(255, 255, 255, 0.7)' : 'rgba(226, 232, 240, 0.35)';
      ctx.stroke();

      // Liquid chamber
      if (!isMatteWhite) {
        const pad = 6 * scale;
        const lx = bx + pad;
        const lw = w - pad * 2;
        const lh = (h - pad * 2) * 0.82;
        const ly = by + h - pad - lh;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(lx, ly, lw, lh, Math.max(4, radius - 4));
        ctx.clip();

        const liqGrad = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
        liqGrad.addColorStop(0, frag.bottleStyle.liquidColor + 'CC');
        liqGrad.addColorStop(0.5, frag.bottleStyle.liquidColor + '99');
        liqGrad.addColorStop(1, frag.bottleStyle.glassTint + 'EE');
        ctx.fillStyle = liqGrad;
        ctx.fillRect(lx, ly, lw, lh);

        // Meniscus wave
        ctx.beginPath();
        ctx.moveTo(lx, ly + 4);
        for (let x = 0; x <= lw; x += 6) {
          const wy = ly + 3 + Math.sin(time * 2.2 + x * 0.08 + phaseOffset) * 2.1;
          ctx.lineTo(lx + x, wy);
        }
        ctx.lineTo(lx + lw, ly + 14);
        ctx.lineTo(lx, ly + 14);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fill();
        ctx.restore();
      }

      // Specular glass highlight
      ctx.beginPath();
      ctx.roundRect(
        bx + 7 * scale + yawOffset * 0.15,
        by + 10 * scale,
        6 * scale,
        h - 20 * scale,
        4
      );
      ctx.fillStyle = isMatteWhite ? 'rgba(255,255,255,0.55)' : 'rgba(255, 255, 255, 0.18)';
      ctx.fill();

      // Collar & Cap
      const collarW = 24 * scale;
      const collarH = 10 * scale;
      const capW = frag.bottleStyle.shape === 'architectural' ? 42 * scale : 32 * scale;
      const capH = 28 * scale;
      const cStops = capColors[frag.bottleStyle.capFinish] || capColors.silver;

      const capGrad = ctx.createLinearGradient(cx - capW / 2, by - capH, cx + capW / 2, by);
      capGrad.addColorStop(0, cStops[0]);
      capGrad.addColorStop(0.5, cStops[1]);
      capGrad.addColorStop(1, cStops[2]);

      ctx.fillStyle = capGrad;
      ctx.fillRect(cx - collarW / 2 + yawOffset * 0.4, by - collarH, collarW, collarH);

      ctx.beginPath();
      ctx.roundRect(cx - capW / 2 + yawOffset * 0.4, by - collarH - capH, capW, capH, 5 * scale);
      ctx.fillStyle = capGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Label Plate
      const plateW = w * 0.78;
      const plateH = h * 0.44;
      const px = bx + (w - plateW) / 2;
      const py = by + h * 0.33;
      ctx.fillStyle = isMatteWhite ? 'rgba(15, 23, 42, 0.92)' : 'rgba(7, 11, 20, 0.85)';
      ctx.beginPath();
      ctx.roundRect(px, py, plateW, plateH, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${Math.max(8, Math.round(8.2 * scale))}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(frag.house.toUpperCase().slice(0, 14), px + plateW / 2, py + 14 * scale);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 ${Math.max(9, Math.round(9.8 * scale))}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const shortName = frag.name.length > 14 ? frag.name.slice(0, 13) + '…' : frag.name;
      ctx.fillText(shortName, px + plateW / 2, py + 29 * scale);

      ctx.fillStyle = frag.inUserCollection ? '#34D399' : '#38BDF8';
      ctx.font = `600 ${Math.max(7, Math.round(7.8 * scale))}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(
        `${frag.concentration} · ${frag.inUserCollection ? 'SHELF' : 'CATALOG'}`,
        px + plateW / 2,
        py + 43 * scale
      );

      // Role Label under bottle
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(roleLabel, cx + yawOffset * 0.4, by + h + 34);

      ctx.restore();
    };

    const render = () => {
      if (!prefersReducedMotion) {
        time += 0.016;
      }
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);

      const bgGlowColor =
        studioLight === 'cyan'
          ? 'rgba(14, 165, 233, 0.15)'
          : studioLight === 'amber'
          ? 'rgba(245, 158, 11, 0.15)'
          : 'rgba(16, 185, 129, 0.13)';

      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height * 0.46,
        20,
        width / 2,
        height * 0.46,
        Math.max(width, height) * 0.62
      );
      bgGrad.addColorStop(0, bgGlowColor);
      bgGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Studio perspective floor lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      const horizonY = height * 0.72;
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(width / 2 + i * 36, horizonY);
        ctx.lineTo(width / 2 + i * 110, height);
        ctx.stroke();
      }
      for (let r = 0; r < 4; r++) {
        const y = horizonY + r * 24;
        ctx.beginPath();
        ctx.moveTo(width * 0.1, y);
        ctx.lineTo(width * 0.9, y);
        ctx.stroke();
      }

      // Orbiting scent note labels
      const allNotes = [...topLift.notes.top.slice(0, 2), ...anchor.notes.base.slice(0, 2)];
      allNotes.forEach((note, idx) => {
        const angle = time * 0.42 + (idx * Math.PI) / 2 + rotation.yaw;
        const rx = width * 0.35;
        const ry = height * 0.24;
        const px = width / 2 + Math.cos(angle) * rx;
        const py = height * 0.44 + Math.sin(angle) * ry;

        ctx.save();
        ctx.fillStyle = 'rgba(13, 19, 34, 0.86)';
        ctx.strokeStyle =
          idx < 2 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 1;
        ctx.font = '500 10px "Plus Jakarta Sans", system-ui, sans-serif';
        const textW = ctx.measureText(note).width + 18;
        ctx.beginPath();
        ctx.roundRect(px - textW / 2, py - 11, textW, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.fillText(note, px, py + 3.5);
        ctx.restore();
      });

      // Fusion bridge arc
      const leftX = width * 0.34;
      const rightX = width * 0.66;
      const centerY = height * 0.48;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX, centerY);
      ctx.quadraticCurveTo(width / 2, centerY - 54 - Math.sin(time * 2) * 8, rightX, centerY);
      const bridgeGrad = ctx.createLinearGradient(leftX, centerY, rightX, centerY);
      bridgeGrad.addColorStop(0, '#F59E0B99');
      bridgeGrad.addColorStop(0.5, '#38BDF8CC');
      bridgeGrad.addColorStop(1, '#10B98199');
      ctx.strokeStyle = bridgeGrad;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -time * 18;
      ctx.stroke();
      ctx.restore();

      const scale = Math.min(1.12, Math.max(0.78, width / 540));
      drawBottle(leftX, centerY, scale, anchor, 'BASE ANCHOR', 0);
      drawBottle(rightX, centerY, scale, topLift, 'TOP-LIFT', 1.4);

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [anchor, topLift, rotation, studioLight]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setRotation((prev) => ({
      yaw: prev.yaw + dx * 0.012,
      pitch: Math.max(-0.5, Math.min(0.5, prev.pitch + dy * 0.008)),
    }));
  };

  const handlePointerUp = () => setIsDragging(false);

  return (
    <div
      className={`relative w-full ${
        compact ? 'h-[360px] sm:h-[410px]' : 'h-[380px] sm:h-[430px]'
      } rounded-2xl bg-[#060911] border border-slate-800/80 overflow-hidden select-none shadow-2xl`}
    >
      {/* Top Studio Controls */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-lg bg-slate-950/85 border border-slate-800/90 backdrop-blur-md">
          <span className="text-[11px] font-mono tracking-wider text-slate-300 whitespace-nowrap">
            3D Stage · Drag to Orbit
          </span>
        </div>

        <div className="flex items-center gap-1 pointer-events-auto bg-slate-950/85 border border-slate-800/90 rounded-lg p-1 backdrop-blur-md">
          {(['cyan', 'amber', 'emerald'] as StudioLightMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setStudioLight(mode)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono capitalize transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                studioLight === mode
                  ? 'bg-slate-800 text-white border border-slate-600'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        aria-label={`Interactive 3D stage displaying ${anchor.house} ${anchor.name} and ${topLift.house} ${topLift.name}`}
      />

      {/* Bottom Live Readout Strip */}
      <div className="absolute bottom-3 left-3 right-3 z-10 grid grid-cols-3 gap-2 pointer-events-none">
        <div className="px-3 py-2 rounded-xl bg-slate-950/88 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400">Projection / Tension</div>
          <div className="text-xs sm:text-sm font-semibold text-cyan-400 tabular-nums font-mono">
            {telemetry.projectionScore}/10 · {telemetry.tensionScore}%
          </div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/88 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400">Longevity</div>
          <div className="text-xs sm:text-sm font-semibold text-emerald-400 tabular-nums font-mono">
            {telemetry.estimatedLongevityHours} hrs
          </div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/88 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400">Sillage Radius</div>
          <div className="text-xs sm:text-sm font-semibold text-amber-400 tabular-nums font-mono">
            {telemetry.sillageRadiusMeters} m trail
          </div>
        </div>
      </div>
    </div>
  );
};
