import React from 'react';
import { HourlyDecayPoint } from '../data/olfactoryEngineering';

interface LongevityDecayChartSVGProps {
  hourlyCurve: HourlyDecayPoint[];
  activeHour?: number;
}

export const LongevityDecayChartSVG: React.FC<LongevityDecayChartSVGProps> = ({
  hourlyCurve,
  activeHour,
}) => {
  const w = 420;
  const h = 150;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const safeCurve = hourlyCurve.length > 1 ? hourlyCurve : [];

  const toPoints = (key: 'anchorIntensity' | 'topLiftIntensity' | 'totalProjection') =>
    safeCurve
      .map((d, i) => {
        const x = padL + (i / Math.max(1, safeCurve.length - 1)) * plotW;
        const y = padT + plotH - (Math.min(100, Math.max(0, d[key])) / 100) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const clampedActiveHour =
    typeof activeHour === 'number' ? Math.min(14, Math.max(0, activeHour)) : null;
  const activeX =
    clampedActiveHour !== null ? padL + (clampedActiveHour / 14) * plotW : null;

  const interpolatedPoint = (() => {
    if (clampedActiveHour === null || safeCurve.length === 0) return null;
    const lo = Math.floor(clampedActiveHour);
    const hi = Math.min(safeCurve.length - 1, Math.ceil(clampedActiveHour));
    const frac = clampedActiveHour - lo;
    const p0 = safeCurve[lo] ?? safeCurve[0];
    const p1 = safeCurve[hi] ?? p0;
    const lerp = (a: number, b: number) => a + (b - a) * frac;
    return {
      top: lerp(p0.topLiftIntensity, p1.topLiftIntensity),
      anchor: lerp(p0.anchorIntensity, p1.anchorIntensity),
      total: lerp(p0.totalProjection, p1.totalProjection),
    };
  })();

  const valToY = (val: number) =>
    padT + plotH - (Math.min(100, Math.max(0, val)) / 100) * plotH;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="14-uurs olfactorische verdamping en fusiecurve"
      >
        {[0, 50, 100].map((val) => {
          const y = padT + plotH - (val / 100) * plotH;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="rgba(148,163,184,0.14)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[#9FB2C9]/70 text-[9px] font-mono"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {[0, 3, 7, 11, 14].map((hr) => {
          const x = padL + (hr / 14) * plotW;
          return (
            <text
              key={hr}
              x={x}
              y={h - 6}
              textAnchor="middle"
              className="fill-[#9FB2C9]/80 text-[9px] font-mono"
            >
              {hr}h
            </text>
          );
        })}

        {/* Base Anchor curve (dashed amber) */}
        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="4 3"
          strokeLinecap="round"
          points={toPoints('anchorIntensity')}
        />

        {/* Top-Lift curve (solid emerald) */}
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          points={toPoints('topLiftIntensity')}
        />

        {/* Combined Fusion Sillage (solid sky-blue) */}
        <polyline
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          points={toPoints('totalProjection')}
        />

        {/* Synced Active Hour Marker */}
        {activeX !== null && interpolatedPoint && (
          <g>
            <line
              x1={activeX}
              x2={activeX}
              y1={padT}
              y2={padT + plotH}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx={activeX}
              cy={valToY(interpolatedPoint.anchor)}
              r="3.2"
              fill="#F59E0B"
              stroke="#080C16"
              strokeWidth="1.2"
            />
            <circle
              cx={activeX}
              cy={valToY(interpolatedPoint.top)}
              r="3.2"
              fill="#10B981"
              stroke="#080C16"
              strokeWidth="1.2"
            />
            <circle
              cx={activeX}
              cy={valToY(interpolatedPoint.total)}
              r="4"
              fill="#38BDF8"
              stroke="#ffffff"
              strokeWidth="1.3"
            />
          </g>
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] font-mono text-[#9FB2C9] tabular-nums">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-[#38BDF8] inline-block" />
          <span>
            Fusion Sillage
            {interpolatedPoint ? ` (${Math.round(interpolatedPoint.total)}%)` : ''}
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-[#10B981] inline-block" />
          <span>
            Top-Lift (0–4h)
            {interpolatedPoint ? ` (${Math.round(interpolatedPoint.top)}%)` : ''}
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 border-t border-dashed border-[#F59E0B] inline-block" />
          <span>
            Base Anchor (4–14h)
            {interpolatedPoint ? ` (${Math.round(interpolatedPoint.anchor)}%)` : ''}
          </span>
        </span>
      </div>
    </div>
  );
};
