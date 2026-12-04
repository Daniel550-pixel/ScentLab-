import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import {
  getNicheBenchmarkForBottle,
  RADAR_AXES,
  RadarScores5Axis,
} from '../data/olfactoryEngineering';

interface NicheBenchmarkRadarProps {
  baseBottle: Fragrance;
  topBottle: Fragrance;
}

export const NicheBenchmarkRadar: React.FC<NicheBenchmarkRadarProps> = ({
  baseBottle,
  topBottle,
}) => {
  const [inspectRole, setInspectRole] = useState<'base' | 'top'>('base');
  const [hoveredAxis, setHoveredAxis] = useState<keyof RadarScores5Axis | null>(null);

  const activeBottle = inspectRole === 'base' ? baseBottle : topBottle;
  const comparison = useMemo(
    () => getNicheBenchmarkForBottle(activeBottle),
    [activeBottle]
  );

  // 5-axis SVG spider radar geometry
  const size = 290;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const maxR = 96;
  const axisCount = RADAR_AXES.length;

  const angleFor = (index: number) =>
    -Math.PI / 2 + (index * 2 * Math.PI) / axisCount;

  const pointAt = (index: number, value0to100: number) => {
    const r = (Math.max(6, value0to100) / 100) * maxR;
    const angle = angleFor(index);
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const buildPolygonPoints = (scores: RadarScores5Axis) =>
    RADAR_AXES.map((axis, idx) => {
      const pt = pointAt(idx, scores[axis.key]);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }).join(' ');

  const ringLevels = [25, 50, 75, 100];
  const primaryFill = inspectRole === 'base' ? 'rgba(212, 175, 55, 0.24)' : 'rgba(56, 189, 248, 0.24)';
  const primaryStroke = inspectRole === 'base' ? '#d4af37' : '#38bdf8';

  const hoveredAxisMeta = hoveredAxis
    ? RADAR_AXES.find((a) => a.key === hoveredAxis)
    : null;

  const bottleEurPerMl = (comparison.bottleEstPrice100mlEur / 100).toFixed(2);
  const nicheEurPerMl = (comparison.benchmarkEstPrice100mlEur / 100).toFixed(2);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Role Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c] flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>03. Niche vs. Arabian DNA Radar & Value Matrix</span>
          </span>
          <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-1">
            {activeBottle.name} vs. {comparison.benchmarkHouse} {comparison.benchmarkName}
          </h3>
          <p className="text-xs text-[#cfd8e3]/75 mt-1">
            {comparison.dnaMatchNotes}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg optical-well gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setInspectRole('base')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              inspectRole === 'base'
                ? 'bg-white text-[#051326] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            {baseBottle.name}
          </button>
          <button
            type="button"
            onClick={() => setInspectRole('top')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              inspectRole === 'top'
                ? 'bg-white text-[#051326] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            {topBottle.name}
          </button>
        </div>
      </div>

      {/* Radar Chart + Matrix Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* 5-Axis SVG Spider Chart */}
        <div className="md:col-span-6 optical-well rounded-2xl p-4 flex flex-col items-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[290px] h-auto overflow-visible"
            role="img"
            aria-label={`Radar vergelijking tussen ${activeBottle.name} en ${comparison.benchmarkName}`}
          >
            {/* Concentric Reference Polygons */}
            {ringLevels.map((lvl) => (
              <polygon
                key={lvl}
                points={RADAR_AXES.map((_, idx) => {
                  const pt = pointAt(idx, lvl);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                }).join(' ')}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
              />
            ))}

            {/* Radial Axis Spokes & Labels */}
            {RADAR_AXES.map((axis, idx) => {
              const outer = pointAt(idx, 100);
              const labelPt = pointAt(idx, 122);
              const isHovered = hoveredAxis === axis.key;
              return (
                <g
                  key={axis.key}
                  onMouseEnter={() => setHoveredAxis(axis.key)}
                  onMouseLeave={() => setHoveredAxis(null)}
                  className="cursor-pointer"
                >
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke={isHovered ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isHovered ? '#ffffff' : 'rgba(207,216,227,0.82)'}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={isHovered ? '700' : '500'}
                  >
                    {axis.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Niche Benchmark Polygon (Dashed Platinum) */}
            <polygon
              points={buildPolygonPoints(comparison.benchmarkScores)}
              fill="rgba(255, 255, 255, 0.06)"
              stroke="rgba(255, 255, 255, 0.72)"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />

            {/* Selected Bottle Polygon */}
            <polygon
              points={buildPolygonPoints(comparison.bottleScores)}
              fill={primaryFill}
              stroke={primaryStroke}
              strokeWidth="2.2"
            />

            {/* Interactive Vertex Nodes */}
            {RADAR_AXES.map((axis, idx) => {
              const pt = pointAt(idx, comparison.bottleScores[axis.key]);
              return (
                <circle
                  key={axis.key}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredAxis === axis.key ? 5 : 3.4}
                  fill={primaryStroke}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                  onMouseEnter={() => setHoveredAxis(axis.key)}
                  onMouseLeave={() => setHoveredAxis(null)}
                  className="cursor-pointer"
                />
              );
            })}
          </svg>

          <div className="w-full pt-2 mt-1 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
            <span className="flex items-center gap-1.5 text-white">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: primaryStroke }}
              />
              {activeBottle.name}
            </span>
            <span className="flex items-center gap-1.5 text-[#cfd8e3]/75">
              <span className="w-3 h-0.5 border-t border-dashed border-white/75 inline-block" />
              {comparison.benchmarkName}
            </span>
          </div>

          {hoveredAxisMeta && (
            <div className="w-full mt-2 px-2.5 py-1.5 rounded-lg bg-black/35 text-[10px] font-mono flex items-center justify-between">
              <span className="text-[#cfd8e3]">{hoveredAxisMeta.label}</span>
              <span className="text-white tabular-nums">
                {comparison.bottleScores[hoveredAxisMeta.key]} vs.{' '}
                {comparison.benchmarkScores[hoveredAxisMeta.key]}
              </span>
            </div>
          )}
        </div>

        {/* Value Efficiency & Axis Matrix */}
        <div className="md:col-span-6 flex flex-col gap-3">
          {/* Cost-per-mL Comparison Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="optical-well rounded-xl p-3">
              <div className="text-[10px] font-mono uppercase text-[#cfd8e3]/65">
                {activeBottle.house}
              </div>
              <div className="text-base font-mono font-semibold text-white tabular-nums mt-0.5">
                €{bottleEurPerMl}/ml
              </div>
              <div className="text-[10px] font-mono text-[#cfd8e3]/55">
                ~€{comparison.bottleEstPrice100mlEur} / 100ml
              </div>
            </div>
            <div className="optical-well rounded-xl p-3">
              <div className="text-[10px] font-mono uppercase text-[#cfd8e3]/65">
                Niche Ref.
              </div>
              <div className="text-base font-mono font-semibold text-[#cfd8e3] tabular-nums mt-0.5">
                €{nicheEurPerMl}/ml
              </div>
              <div className="text-[10px] font-mono text-[#cfd8e3]/55">
                ~€{comparison.benchmarkEstPrice100mlEur} / 100ml
              </div>
            </div>
            <div className="optical-well rounded-xl p-3">
              <div className="text-[10px] font-mono uppercase text-[#f4d97c]/85">
                Efficiëntie
              </div>
              <div className="text-base font-mono font-semibold text-[#f4d97c] tabular-nums mt-0.5">
                {comparison.valueMultiplier}
              </div>
              <div className="text-[10px] font-mono text-[#cfd8e3]/55">
                mL per Euro
              </div>
            </div>
          </div>

          {/* 5-Axis Tabular Breakdown */}
          <div className="optical-well rounded-2xl p-3.5 space-y-2">
            {RADAR_AXES.map((axis) => {
              const bVal = comparison.bottleScores[axis.key];
              const nVal = comparison.benchmarkScores[axis.key];
              return (
                <div key={axis.key} className="text-[11px] font-mono">
                  <div className="flex items-center justify-between text-[#cfd8e3]/80 mb-1">
                    <span>{axis.label}</span>
                    <span className="tabular-nums text-white">
                      {bVal} <span className="text-[#cfd8e3]/45">/ Ref {nVal}</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/50 overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${bVal}%`,
                        backgroundColor: primaryStroke,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[#cfd8e3]/80 leading-relaxed">
            {comparison.structuralDelta}{' '}
            <span className="text-[#cfd8e3]/50">
              (Geschatte geurprofiel- en marktprijsindex per 100 ml ter vergelijking.)
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
