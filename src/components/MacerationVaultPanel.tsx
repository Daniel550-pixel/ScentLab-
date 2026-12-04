import React, { useMemo, useState } from 'react';
import { Calendar, FlaskConical, RotateCcw } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { evaluateMacerationMaturity } from '../data/olfactoryEngineering';

interface MacerationVaultPanelProps {
  baseBottle: Fragrance;
  topBottle: Fragrance;
  firstSprayDates: Record<string, string>;
  onSetFirstSprayDate: (bottleId: string, isoDate: string | null) => void;
}

function formatOffsetDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export const MacerationVaultPanel: React.FC<MacerationVaultPanelProps> = ({
  baseBottle,
  topBottle,
  firstSprayDates,
  onSetFirstSprayDate,
}) => {
  const [targetRole, setTargetRole] = useState<'base' | 'top'>('base');
  const activeBottle = targetRole === 'base' ? baseBottle : topBottle;
  const loggedDate = firstSprayDates[activeBottle.id] || '';

  const maturity = useMemo(
    () => evaluateMacerationMaturity(activeBottle, loggedDate || null),
    [activeBottle, loggedDate]
  );

  // Build SVG curve coordinates (width 420, height 138)
  const chartW = 420;
  const chartH = 138;
  const padX = 28;
  const padY = 18;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const toX = (week: number) => padX + (Math.min(12, week) / 12) * innerW;
  const toY = (pct: number) => padY + (1 - pct / 100) * innerH;

  const sharpnessPath = maturity.curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.week).toFixed(1)} ${toY(pt.sharpness).toFixed(1)}`)
    .join(' ');

  const integrationPath = maturity.curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.week).toFixed(1)} ${toY(pt.integration).toFixed(1)}`)
    .join(' ');

  const integrationAreaPath = `${integrationPath} L ${toX(12).toFixed(1)} ${toY(0).toFixed(
    1
  )} L ${toX(0).toFixed(1)} ${toY(0).toFixed(1)} Z`;

  const markerWeek = Math.min(12, maturity.weeksElapsed);
  const markerX = toX(markerWeek);

  return (
    <div className="flex flex-col gap-5">
      {/* Module Header & Bottle Role Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f4d97c] flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />
            <span>01. Maceration & Batch Aging Vault</span>
          </span>
          <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-1">
            4D Oxidatie- & Rijpingstracker
          </h3>
          <p className="text-xs text-[#cfd8e3]/75 mt-1">
            Log de <strong className="text-white font-medium">First Spray Date</strong> om Midden-Oosterse EDP/Extrait-rijping te volgen en de 3D-vloeistofkleur te verdiepen.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg optical-well gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTargetRole('base')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              targetRole === 'base'
                ? 'bg-white text-[#051326] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            Base: {baseBottle.name}
          </button>
          <button
            type="button"
            onClick={() => setTargetRole('top')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
              targetRole === 'top'
                ? 'bg-white text-[#051326] font-semibold'
                : 'text-[#cfd8e3]/75 hover:text-white'
            }`}
          >
            Lift: {topBottle.name}
          </button>
        </div>
      </div>

      {/* Date Input + Quick Log Presets */}
      <div className="optical-well rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor={`maceration-date-${activeBottle.id}`}
            className="text-xs font-mono text-[#cfd8e3]/85 flex items-center gap-2"
          >
            <Calendar className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>First Spray Date ({activeBottle.house} {activeBottle.name})</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id={`maceration-date-${activeBottle.id}`}
              type="date"
              max={formatOffsetDate(0)}
              value={loggedDate}
              onChange={(e) => onSetFirstSprayDate(activeBottle.id, e.target.value || null)}
              className="px-2.5 py-1.5 rounded-lg bg-[#040d1b] border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-[#d4af37]"
            />
            {loggedDate && (
              <button
                type="button"
                onClick={() => onSetFirstSprayDate(activeBottle.id, null)}
                aria-label="Wis first spray date"
                className="p-1.5 rounded-lg optical-instrument text-[#cfd8e3]/70 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-mono text-[#cfd8e3]/55 mr-1">Snel loggen:</span>
          {[
            { label: 'Vandaag (W0)', days: 0 },
            { label: '14d (Week 2)', days: 14 },
            { label: '35d (Week 5)', days: 35 },
            { label: '70d (Week 10)', days: 70 },
          ].map((preset) => {
            const presetIso = formatOffsetDate(preset.days);
            const active = loggedDate === presetIso;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onSetFirstSprayDate(activeBottle.id, presetIso)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#d4af37] text-[#051326] font-semibold'
                    : 'bg-white/5 text-[#cfd8e3]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scientific Dual-Curve SVG Oxidation Plot */}
      <div className="optical-well rounded-2xl p-4">
        <div className="flex items-center justify-between text-[11px] font-mono mb-2">
          <span className="text-[#f4d97c]">
            {maturity.phaseCode} · {maturity.phaseTitle}
          </span>
          <span className="text-[#cfd8e3]/70 tabular-nums">
            {maturity.isUserLogged
              ? `Gelogd: ${maturity.daysElapsed}d (${maturity.weeksElapsed}w)`
              : 'Niet gelogd · Basisstand Week 0'}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full h-36 overflow-visible"
          role="img"
          aria-label="Maceratie en oxidatiecurve over 12 weken"
        >
          <defs>
            <linearGradient id="macerationGoldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d4af37" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {[25, 50, 75].map((pct) => (
            <line
              key={pct}
              x1={padX}
              x2={chartW - padX}
              y1={toY(pct)}
              y2={toY(pct)}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="2 3"
            />
          ))}

          {/* Week Ticks */}
          {[0, 2, 4, 8, 12].map((wk) => (
            <text
              key={wk}
              x={toX(wk)}
              y={chartH - 2}
              textAnchor="middle"
              fill="rgba(207,216,227,0.55)"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              W{wk}
            </text>
          ))}

          {/* Integration Area & Curve */}
          <path d={integrationAreaPath} fill="url(#macerationGoldArea)" />
          <path
            d={integrationPath}
            fill="none"
            stroke="#d4af37"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Alcohol Sharpness Decay Curve */}
          <path
            d={sharpnessPath}
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="1.75"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />

          {/* Active Position Marker */}
          <line
            x1={markerX}
            x2={markerX}
            y1={padY}
            y2={toY(0)}
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="1"
          />
          <circle
            cx={markerX}
            cy={toY(maturity.resinIntegrationPct)}
            r="4.5"
            fill="#d4af37"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <circle
            cx={markerX}
            cy={toY(maturity.alcoholSharpnessPct)}
            r="3.8"
            fill="#051326"
            stroke="#7dd3fc"
            strokeWidth="1.5"
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8 text-[10px] font-mono text-[#cfd8e3]/75">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#d4af37] inline-block" />
              Hars & Ambroxan Integratie ({maturity.resinIntegrationPct}%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-[#7dd3fc] inline-block" />
              Alcohol-scherpte ({maturity.alcoholSharpnessPct}%)
            </span>
          </div>
          <span>3D Vloeistof-diepte: +{Math.round(maturity.liquidRichnessFactor * 100)}%</span>
        </div>
      </div>

      {/* Telemetry Readouts (Estimated Model Metrics) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="optical-well rounded-xl p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/65">
            Oxidatie
          </div>
          <div className="text-lg font-mono font-semibold text-white tabular-nums mt-0.5">
            {maturity.oxidationPct}%
          </div>
        </div>
        <div className="optical-well rounded-xl p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/65">
            Integratie
          </div>
          <div className="text-lg font-mono font-semibold text-[#f4d97c] tabular-nums mt-0.5">
            {maturity.resinIntegrationPct}%
          </div>
        </div>
        <div className="optical-well rounded-xl p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/65">
            Schatting Duur
          </div>
          <div className="text-lg font-mono font-semibold text-[#bae6fd] tabular-nums mt-0.5">
            +{maturity.estimatedLongevityBonusHours.toFixed(1)}h
          </div>
        </div>
      </div>

      <p className="text-xs text-[#cfd8e3]/80 leading-relaxed">
        {maturity.phaseSummary}{' '}
        <span className="text-[#cfd8e3]/55">
          (Gesimuleerd rijpingsmodel op basis van {activeBottle.concentration}-concentratie.)
        </span>
      </p>
    </div>
  );
};
