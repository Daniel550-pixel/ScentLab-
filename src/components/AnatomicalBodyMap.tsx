import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  FragranceEntity,
  INITIAL_SPRAY_ZONES,
  SprayZoneState,
  TelemetryResult,
} from '../data/globalCatalog';

interface AnatomicalBodyMapProps {
  sprayZones: SprayZoneState[];
  setSprayZones: React.Dispatch<React.SetStateAction<SprayZoneState[]>>;
  anchor: FragranceEntity;
  topLift: FragranceEntity;
  telemetry: TelemetryResult;
}

export const AnatomicalBodyMap: React.FC<AnatomicalBodyMapProps> = ({
  sprayZones,
  setSprayZones,
  anchor,
  topLift,
  telemetry,
}) => {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('chest');
  const activeZone = sprayZones.find((z) => z.zoneId === selectedZoneId) || sprayZones[0];

  const updateSpray = (
    zoneId: string,
    type: 'anchorSprays' | 'topLiftSprays',
    delta: number
  ) => {
    setSprayZones((prev) =>
      prev.map((z) => {
        if (z.zoneId !== zoneId) return z;
        const nextVal = Math.max(0, Math.min(4, z[type] + delta));
        return { ...z, [type]: nextVal };
      })
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Anatomical Silhouette */}
      <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col items-center justify-between">
        <div className="w-full flex items-center justify-between mb-3 gap-3">
          <span className="text-xs font-mono tracking-wider text-slate-400">
            Anatomical Spray-Zone Silhouette
          </span>
          <button
            type="button"
            onClick={() => setSprayZones(INITIAL_SPRAY_ZONES)}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-800/70 transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Zones
          </button>
        </div>

        <svg
          viewBox="0 0 300 310"
          className="w-full max-w-[320px] h-auto my-2"
          role="img"
          aria-label="Anatomical spray zone placement map"
        >
          <defs>
            <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.16)" />
              <stop offset="100%" stopColor="rgba(15, 23, 42, 0.35)" />
            </linearGradient>
          </defs>

          <ellipse
            cx="150"
            cy="34"
            rx="22"
            ry="26"
            fill="url(#bodyGrad)"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.5"
          />
          <path
            d="M136,58 L134,88 L90,104 L62,155 L42,248 L64,254 L86,172 L96,285 L204,285 L214,172 L236,254 L258,248 L238,155 L210,104 L166,88 L164,58 Z"
            fill="url(#bodyGrad)"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          <line
            x1="150"
            y1="88"
            x2="150"
            y2="270"
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="3 3"
          />
          <path d="M98,112 Q150,126 202,112" fill="none" stroke="rgba(148,163,184,0.18)" />

          {sprayZones.map((zone) => {
            const total = zone.anchorSprays + zone.topLiftSprays;
            const isSelected = zone.zoneId === selectedZoneId;
            return (
              <g
                key={zone.zoneId}
                role="button"
                tabIndex={0}
                aria-label={`${zone.label}: ${zone.anchorSprays} anchor sprays, ${zone.topLiftSprays} top-lift sprays`}
                onClick={() => setSelectedZoneId(zone.zoneId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedZoneId(zone.zoneId);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {total > 0 && (
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={14 + total * 5}
                    fill={
                      zone.anchorSprays > 0
                        ? 'rgba(245, 158, 11, 0.24)'
                        : 'rgba(16, 185, 129, 0.24)'
                    }
                  />
                )}
                <circle
                  cx={zone.x}
                  cy={zone.y}
                  r={isSelected ? 11 : 8.5}
                  fill={total > 0 ? '#0F172A' : 'rgba(15, 23, 42, 0.85)'}
                  stroke={isSelected ? '#38BDF8' : total > 0 ? '#10B981' : '#64748B'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                {total > 0 && (
                  <text
                    x={zone.x}
                    y={zone.y + 3.5}
                    textAnchor="middle"
                    className="fill-white text-[10px] font-mono font-bold tabular-nums"
                  >
                    {total}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/60 border border-amber-400" />
            Anchor (Chest / Core)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/60 border border-emerald-400" />
            Top-Lift (Neck / Collar)
          </span>
        </div>
      </div>

      {/* Right: Zone Editor & Distribution Matrix */}
      <div className="lg:col-span-6 space-y-5 flex flex-col justify-between">
        <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <span className="text-[11px] font-mono text-cyan-400">Selected Target Zone</span>
              <h3 className="text-lg font-semibold text-white">{activeZone.label}</h3>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              Region · {activeZone.region}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/65 border border-amber-500/25">
              <div className="text-xs font-mono text-amber-400 mb-1">Base-Heavy Anchor</div>
              <div className="text-sm font-medium text-slate-200 truncate mb-3">{anchor.name}</div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => updateSpray(activeZone.zoneId, 'anchorSprays', -1)}
                  aria-label="Decrease anchor sprays"
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  −
                </button>
                <span className="text-base font-mono font-bold text-amber-400 tabular-nums whitespace-nowrap">
                  {activeZone.anchorSprays} sprays
                </span>
                <button
                  type="button"
                  onClick={() => updateSpray(activeZone.zoneId, 'anchorSprays', 1)}
                  aria-label="Increase anchor sprays"
                  className="w-10 h-10 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/65 border border-emerald-500/25">
              <div className="text-xs font-mono text-emerald-400 mb-1">Top-Lift Layer</div>
              <div className="text-sm font-medium text-slate-200 truncate mb-3">{topLift.name}</div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => updateSpray(activeZone.zoneId, 'topLiftSprays', -1)}
                  aria-label="Decrease top-lift sprays"
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  −
                </button>
                <span className="text-base font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                  {activeZone.topLiftSprays} sprays
                </span>
                <button
                  type="button"
                  onClick={() => updateSpray(activeZone.zoneId, 'topLiftSprays', 1)}
                  aria-label="Increase top-lift sprays"
                  className="w-10 h-10 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold transition cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div
            className={`mt-4 pt-3 border-t text-xs leading-relaxed ${
              telemetry.cloyingRisk === 'HIGH'
                ? 'border-rose-500/35 text-rose-200'
                : 'border-slate-800/80 text-slate-300'
            }`}
          >
            <strong className="font-mono text-cyan-400 mr-1.5">Thermal Rule ·</strong>
            {telemetry.cloyingMessage}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
          <h4 className="text-xs font-mono tracking-wider text-slate-400 mb-3 tabular-nums">
            Active Spray Distribution Matrix · {telemetry.totalMlAtomized} ml atomized
          </h4>
          <div className="divide-y divide-slate-800/70">
            {sprayZones.map((z) => (
              <button
                key={z.zoneId}
                type="button"
                onClick={() => setSelectedZoneId(z.zoneId)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-left transition cursor-pointer rounded-lg ${
                  z.zoneId === selectedZoneId
                    ? 'bg-slate-800/70 text-white'
                    : 'hover:bg-slate-900/60 text-slate-300'
                }`}
              >
                <span className="text-xs font-medium">{z.label}</span>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                  <span className="text-amber-400">Anchor: {z.anchorSprays}</span>
                  <span className="text-emerald-400">Lift: {z.topLiftSprays}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
