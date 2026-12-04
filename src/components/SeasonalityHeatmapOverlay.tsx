import React, { useEffect, useMemo, useState } from 'react';
import { Thermometer, X, Calendar } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import {
  buildComparisonHeatmap,
  SEASONS,
  SeasonKey,
  TEMP_BANDS,
  TempBandKey,
} from '../utils/seasonalityEngine';

interface SeasonalityHeatmapOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  bottle: Fragrance;
  partner: Fragrance | null;
}

type HeatmapMode = 'blend' | 'base' | 'partner';

function getCellHeatStyle(score: number, mode: HeatmapMode): React.CSSProperties {
  const ratio = Math.max(0, Math.min(1, score / 100));
  if (mode === 'partner') {
    const alpha = 0.08 + ratio * 0.58;
    return {
      backgroundColor: `rgba(192, 132, 252, ${alpha.toFixed(2)})`,
      borderColor: ratio >= 0.72 ? 'rgba(216, 180, 254, 0.7)' : 'rgba(192, 132, 252, 0.24)',
    };
  }
  if (mode === 'blend') {
    if (ratio >= 0.74) {
      return {
        backgroundColor: `rgba(52, 211, 153, ${(0.22 + ratio * 0.45).toFixed(2)})`,
        borderColor: 'rgba(110, 231, 183, 0.65)',
      };
    }
    return {
      backgroundColor: `rgba(187, 204, 215, ${(0.08 + ratio * 0.36).toFixed(2)})`,
      borderColor: ratio >= 0.55 ? 'rgba(215, 226, 234, 0.45)' : 'rgba(215, 226, 234, 0.16)',
    };
  }
  const alpha = 0.08 + ratio * 0.5;
  return {
    backgroundColor: `rgba(187, 204, 215, ${alpha.toFixed(2)})`,
    borderColor: ratio >= 0.74 ? 'rgba(215, 226, 234, 0.75)' : 'rgba(215, 226, 234, 0.18)',
  };
}

function getBarPercent(tempC: number): number {
  return Math.max(0, Math.min(100, ((tempC + 5) / 40) * 100));
}

export const SeasonalityHeatmapOverlay: React.FC<SeasonalityHeatmapOverlayProps> = ({
  isOpen,
  onClose,
  bottle,
  partner,
}) => {
  const comparison = useMemo(
    () => buildComparisonHeatmap(bottle, partner),
    [bottle, partner]
  );

  const hasPartnerKnown = Boolean(partner && comparison.partner?.known && comparison.blendMatrix);
  const [mode, setMode] = useState<HeatmapMode>(hasPartnerKnown ? 'blend' : 'base');
  const [hoveredCell, setHoveredCell] = useState<{
    band: TempBandKey;
    season: SeasonKey;
  } | null>(null);

  useEffect(() => {
    setMode(hasPartnerKnown ? 'blend' : 'base');
    setHoveredCell(null);
  }, [bottle.id, partner?.id, hasPartnerKnown]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeMatrix =
    mode === 'blend' && comparison.blendMatrix
      ? comparison.blendMatrix
      : mode === 'partner' && comparison.partner?.known
      ? comparison.partner.matrix
      : comparison.base.matrix;

  const hoveredBandDef = hoveredCell
    ? TEMP_BANDS.find((b) => b.key === hoveredCell.band)
    : null;
  const hoveredSeasonDef = hoveredCell
    ? SEASONS.find((s) => s.key === hoveredCell.season)
    : null;

  return (
    <div
      role="dialog"
      aria-label="Seasonality Heatmap Overlay"
      className="absolute inset-0 z-20 rounded-3xl bg-[#0C0C0C]/96 backdrop-blur-md border border-[#D7E2EA]/30 p-5 flex flex-col gap-3.5 overflow-y-auto shadow-2xl"
    >
      {/* Overlay Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#D7E2EA]/16">
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/80">
            Seasonality Heatmap Overlay
          </div>
          <h3 className="text-sm font-bold text-[#D7E2EA] flex items-center gap-2 mt-0.5">
            <Thermometer className="w-4 h-4 text-[#BBCCD7] shrink-0" />
            <span className="truncate">
              {hasPartnerKnown && partner
                ? `Klimaat & Seizoen: ${bottle.name} × ${partner.name}`
                : `Klimaat & Seizoen: ${bottle.house} ${bottle.name}`}
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasPartnerKnown && partner && (
            <div className="flex items-center p-0.5 rounded-full bg-[#141414] border border-[#D7E2EA]/20">
              <button
                type="button"
                onClick={() => setMode('blend')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap ${
                  mode === 'blend'
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
                }`}
              >
                Overlap
              </button>
              <button
                type="button"
                onClick={() => setMode('base')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap ${
                  mode === 'base'
                    ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                    : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
                }`}
              >
                Basis
              </button>
              <button
                type="button"
                onClick={() => setMode('partner')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap ${
                  mode === 'partner'
                    ? 'bg-purple-400/25 text-purple-200'
                    : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
                }`}
              >
                Partner
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Sluit Seasonality Heatmap"
            className="px-3 py-1.5 rounded-full text-[11px] font-mono bg-[#141414] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] text-[#D7E2EA] border border-[#D7E2EA]/25 transition flex items-center gap-1 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Sluiten</span>
          </button>
        </div>
      </div>

      {!comparison.base.known ? (
        <div className="rounded-2xl bg-[#141414] border border-[#D7E2EA]/16 p-4 text-xs text-[#BBCCD7]/80">
          Onvoldoende seizoens-, zwaarte- en temperatuurgegevens in het bronbestand voor{' '}
          {bottle.house} {bottle.name}.
        </div>
      ) : (
        <>
          {/* Temperature Range Comparison Ruler (-5°C to 35°C) */}
          <div className="rounded-2xl bg-[#141414] border border-[#D7E2EA]/16 p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-[#BBCCD7]">
                Optimaal temperatuurbereik ({bottle.name}):{' '}
                <strong className="text-[#D7E2EA]">{comparison.base.optimalTempRange}</strong>
              </span>
              <span className="text-[#D7E2EA]/85 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#BBCCD7]" />
                {comparison.base.peakSeasons}
              </span>
            </div>

            {/* Linear Temperature Bar for Base */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[10px] font-mono">
                <span className="w-24 truncate text-[#D7E2EA] shrink-0">{bottle.name}</span>
                <div className="relative flex-1 h-2.5 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/18 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#646973] to-[#BBCCD7]"
                    style={{
                      left: `${getBarPercent(comparison.base.optimalMinC)}%`,
                      width: `${Math.max(
                        6,
                        getBarPercent(comparison.base.optimalMaxC) -
                          getBarPercent(comparison.base.optimalMinC)
                      )}%`,
                    }}
                  />
                </div>
                <span className="w-24 text-right text-[#BBCCD7] tabular-nums shrink-0">
                  {comparison.base.optimalMinC}° – {comparison.base.optimalMaxC}°C
                </span>
              </div>

              {hasPartnerKnown && partner && comparison.partner && (
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="w-24 truncate text-purple-300 shrink-0">{partner.name}</span>
                  <div className="relative flex-1 h-2.5 rounded-full bg-[#0C0C0C] border border-purple-400/25 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-purple-500/80 to-purple-300"
                      style={{
                        left: `${getBarPercent(comparison.partner.optimalMinC)}%`,
                        width: `${Math.max(
                          6,
                          getBarPercent(comparison.partner.optimalMaxC) -
                            getBarPercent(comparison.partner.optimalMinC)
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="w-24 text-right text-purple-200/85 tabular-nums shrink-0">
                    {comparison.partner.optimalMinC}° – {comparison.partner.optimalMaxC}°C
                  </span>
                </div>
              )}

              {/* Axis ticks */}
              <div className="flex items-center gap-2 text-[9px] font-mono text-[#646973]">
                <span className="w-24 shrink-0" />
                <div className="flex-1 flex justify-between tabular-nums">
                  <span>-5°C</span>
                  <span>5°C</span>
                  <span>15°C</span>
                  <span>25°C</span>
                  <span>35°C</span>
                </div>
                <span className="w-24 shrink-0" />
              </div>
            </div>

            <p className="text-[11px] text-[#BBCCD7]/80 leading-snug">
              {comparison.comparisonNote}
            </p>
          </div>

          {/* 5 x 4 Seasonality Heatmap Grid */}
          <div className="rounded-2xl bg-[#141414] border border-[#D7E2EA]/16 p-3.5">
            <div className="grid grid-cols-[105px_repeat(4,minmax(0,1fr))] gap-1.5 items-center text-[11px] font-mono">
              <div className="text-[10px] text-[#646973]">Temperatuur</div>
              {SEASONS.map((season) => (
                <div
                  key={season.key}
                  className="text-center font-semibold text-[#D7E2EA] py-1"
                >
                  {season.label}
                </div>
              ))}

              {TEMP_BANDS.map((band) => (
                <React.Fragment key={band.key}>
                  <div className="pr-1.5 py-1">
                    <div className="text-[11px] font-semibold text-[#D7E2EA] tabular-nums">
                      {band.rangeLabel}
                    </div>
                    <div className="text-[9px] text-[#646973] truncate">
                      {band.descriptor}
                    </div>
                  </div>

                  {SEASONS.map((season) => {
                    const score = activeMatrix[band.key][season.key];
                    const baseScore = comparison.base.matrix[band.key][season.key];
                    const partnerScore = comparison.partner?.known
                      ? comparison.partner.matrix[band.key][season.key]
                      : null;
                    const isFocused =
                      hoveredCell?.band === band.key && hoveredCell?.season === season.key;

                    return (
                      <button
                        key={`${band.key}-${season.key}`}
                        type="button"
                        onMouseEnter={() =>
                          setHoveredCell({ band: band.key, season: season.key })
                        }
                        onFocus={() =>
                          setHoveredCell({ band: band.key, season: season.key })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                        style={getCellHeatStyle(score, mode)}
                        className={`h-11 rounded-xl border transition flex flex-col items-center justify-center tabular-nums ${
                          isFocused ? 'ring-2 ring-white scale-[1.02]' : ''
                        }`}
                      >
                        <span className="text-xs font-bold text-white">{score}%</span>
                        {hasPartnerKnown && mode === 'blend' && partnerScore !== null && (
                          <span className="text-[9px] text-[#D7E2EA]/80">
                            {baseScore} / {partnerScore}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>

            {/* Interactive Cell Readout */}
            <div className="mt-2.5 pt-2.5 border-t border-[#D7E2EA]/14 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              {hoveredCell && hoveredBandDef && hoveredSeasonDef ? (
                <div className="text-[#D7E2EA]">
                  <span className="text-[#BBCCD7] font-semibold">
                    {hoveredSeasonDef.label} ({hoveredBandDef.rangeLabel}):
                  </span>{' '}
                  {bottle.name} {comparison.base.matrix[hoveredCell.band][hoveredCell.season]}%
                  {hasPartnerKnown && partner && comparison.partner ? (
                    <>
                      {' · '}
                      <span className="text-purple-300">
                        {partner.name} {comparison.partner.matrix[hoveredCell.band][hoveredCell.season]}%
                      </span>
                      {comparison.blendMatrix && (
                        <>
                          {' · '}
                          <span className="text-emerald-300">
                            Combi {comparison.blendMatrix[hoveredCell.band][hoveredCell.season]}%
                          </span>
                        </>
                      )}
                    </>
                  ) : null}
                </div>
              ) : (
                <div className="text-[#646973]">
                  Beweeg over een cel om geschiktheid voor basis en partner te inspecteren
                </div>
              )}

              <div className="text-[10px] text-[#646973]">
                {comparison.base.sourceSummary}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
