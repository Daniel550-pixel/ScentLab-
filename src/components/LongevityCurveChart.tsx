import React from 'react';
import { HourlyCurvePoint } from '../data/globalCatalog';

interface LongevityCurveChartProps {
  hourlyCurve: HourlyCurvePoint[];
}

export const LongevityCurveChart: React.FC<LongevityCurveChartProps> = ({ hourlyCurve }) => {
  const w = 420;
  const h = 152;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toPoints = (key: keyof Omit<HourlyCurvePoint, 'hour'>) =>
    hourlyCurve
      .map((d, i) => {
        const x = padL + (i / Math.max(1, hourlyCurve.length - 1)) * plotW;
        const y = padT + plotH - (d[key] / 100) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="14-hour projection decay and fusion longevity curve"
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
                stroke="rgba(148,163,184,0.12)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 text-[9px] font-mono tabular-nums"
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
              className="fill-slate-400 text-[9px] font-mono tabular-nums"
            >
              {hr}h
            </text>
          );
        })}

        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="4 3"
          points={toPoints('anchorIntensity')}
        />
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
          points={toPoints('topLiftIntensity')}
        />
        <polyline
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          points={toPoints('totalProjection')}
        />
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-2 text-[11px] font-mono text-slate-400 tabular-nums">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Fusion Sillage
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Top-Lift (0–4h)
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Base Anchor (4–14h)
        </span>
      </div>
    </div>
  );
};
