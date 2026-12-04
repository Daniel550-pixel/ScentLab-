import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { buildPerfumeLines, resolveBottleVisualPalette } from '../utils/perfumeLines';
import { IngredientArtwork } from './IngredientArtwork';

interface CollectionShowcaseSectionProps {
  bottles: Fragrance[];
  selectedId?: string;
  onSelectBottle: (bottleId: string) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

function resolveBottleSurfaceGradient(bottle: Fragrance): {
  bodyGradient: string;
  capGradient: string;
  labelBorder: string;
  labelText: string;
} {
  const tint = bottle.tint || '#D97706';
  const temp = bottle.temp;

  if (temp === 'Donker' || bottle.concentration.toLowerCase().includes('elixir')) {
    return {
      bodyGradient: `linear-gradient(135deg, ${tint}cc 0%, #1a1a22 52%, #08090c 100%)`,
      capGradient: 'linear-gradient(90deg, #b88a28, #f7df8b 40%, #c69732 70%, #8c6518)',
      labelBorder: '#d4af37',
      labelText: '#f4d97c',
    };
  }
  if (temp === 'Warm') {
    return {
      bodyGradient: `linear-gradient(135deg, ${tint}d6 0%, #5c2210 56%, #220a04 100%)`,
      capGradient: 'linear-gradient(90deg, #b88a28, #f7df8b 40%, #c69732 70%, #8c6518)',
      labelBorder: '#d4af37',
      labelText: '#f4d97c',
    };
  }
  if (temp === 'Fris') {
    return {
      bodyGradient: `linear-gradient(135deg, ${tint}cc 0%, #16375e 56%, #071426 100%)`,
      capGradient: 'linear-gradient(90deg, #94a3b8, #f1f5f9 42%, #cbd5e1 72%, #64748b)',
      labelBorder: '#bbccd7',
      labelText: '#e2ecf2',
    };
  }
  return {
    bodyGradient: `linear-gradient(135deg, ${tint}c4 0%, #24262c 55%, #0d0e12 100%)`,
    capGradient: 'linear-gradient(90deg, #b88a28, #f7df8b 40%, #c69732 70%, #8c6518)',
    labelBorder: '#d4af37',
    labelText: '#f4d97c',
  };
}

export const CollectionShowcaseSection: React.FC<CollectionShowcaseSectionProps> = ({
  bottles,
  selectedId,
  onSelectBottle,
  title = 'Explore The Collection',
  subtitle = 'Selecteer een parfumlijn of flacon — ingrediënten & geurkleuring ontvouwen zich achter de fles',
  compact = false,
}) => {
  const perfumeLines = useMemo(() => buildPerfumeLines(bottles), [bottles]);
  const [activeLineKey, setActiveLineKey] = useState<string>('ALL');
  const [pageIdx, setPageIdx] = useState(0);

  const activeLine = useMemo(
    () => perfumeLines.find((l) => l.key === activeLineKey) || perfumeLines[0],
    [perfumeLines, activeLineKey]
  );

  const lineBottles = activeLine ? activeLine.bottles : [];
  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(lineBottles.length / pageSize));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const visibleFour = lineBottles.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const handleChangeLine = (key: string) => {
    setActiveLineKey(key);
    setPageIdx(0);
  };

  return (
    <section
      className={`rounded-3xl overflow-hidden border border-[#D7E2EA]/16 shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${
        compact ? 'p-4 sm:p-6' : 'px-5 sm:px-10 py-12 sm:py-16'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 24%, #0b2447 0%, #06152b 52%, #0c0c0c 100%)',
      }}
    >
      <div className="max-w-[1320px] mx-auto">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.24em] text-[#BBCCD7]/80 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{activeLine ? `${activeLine.label} · ${lineBottles.length} Flacons` : 'SCENTLAB Collectie'}</span>
          </div>
          <h2
            className={`font-medium uppercase tracking-[0.14em] text-white ${
              compact ? 'text-xl sm:text-2xl' : 'text-[clamp(1.6rem,3vw,2.45rem)]'
            }`}
          >
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#cfd8e3]/75 max-w-xl mx-auto mt-2">
            {subtitle}
          </p>
        </div>

        {/* Perfume Line Filter Tabs */}
        <div className="flex items-center justify-between gap-3 mb-8 sm:mb-10">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-1">
            {perfumeLines.slice(0, 14).map((line) => {
              const active = line.key === activeLine?.key;
              return (
                <button
                  key={line.key}
                  type="button"
                  onClick={() => handleChangeLine(line.key)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border-white text-[#051326] font-semibold'
                      : 'bg-[#051326]/70 border-white/15 text-[#cfd8e3]/80 hover:border-white/40 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: line.accentTint }}
                  />
                  <span>{line.label}</span>
                  <span
                    className={`text-[9px] tabular-nums ${
                      active ? 'text-[#051326]/70' : 'text-[#cfd8e3]/55'
                    }`}
                  >
                    {line.bottles.length}
                  </span>
                </button>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPageIdx((p) => (p - 1 + totalPages) % totalPages)}
                aria-label="Vorige 4 parfums"
                className="w-8 h-8 rounded-full border border-white/25 bg-[#051326]/70 hover:bg-white text-white hover:text-[#051326] flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono text-[#cfd8e3]/80 px-1 tabular-nums">
                {safePage + 1}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPageIdx((p) => (p + 1) % totalPages)}
                aria-label="Volgende 4 parfums"
                className="w-8 h-8 rounded-full border border-white/25 bg-[#051326]/70 hover:bg-white text-white hover:text-[#051326] flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* 4-Column Collection Grid with Vertical Gradient Hairline Dividers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-start">
          {visibleFour.map((bottle, idx) => {
            const isSelected = bottle.id === selectedId;
            const palette = resolveBottleVisualPalette(bottle);
            const style = resolveBottleSurfaceGradient(bottle);
            const leftNote = bottle.notes[0] || null;
            const rightNote = bottle.notes[1] || bottle.notes[0] || null;
            const frontNote = bottle.notes[2] || null;
            const fillPct = Math.round(Math.min(92, Math.max(40, (bottle.liquidFill || 0.74) * 100)));

            return (
              <button
                key={bottle.id}
                type="button"
                onClick={() => onSelectBottle(bottle.id)}
                className={`group relative px-4 sm:px-6 pt-3 pb-6 flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-1.5 cursor-pointer focus:outline-none ${
                  idx < visibleFour.length - 1
                    ? "lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[10%] lg:after:h-[82%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.14)_15%,rgba(255,255,255,0.14)_85%,transparent)]"
                    : ''
                }`}
              >
                {/* Layered Stage: Floor Shadow + Ingredients BEHIND Bottle + Foreground Bottle */}
                <div className="relative w-[220px] h-[250px] mb-6 flex items-end justify-center">
                  {/* Soft Scent Glow Behind Bottle */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] rounded-full transition-all duration-300 group-hover:scale-110"
                    style={{
                      background: `radial-gradient(circle, ${palette.primaryGlow}52 0%, ${palette.secondaryGlow}22 48%, transparent 74%)`,
                      filter: 'blur(22px)',
                      opacity: isSelected ? 1 : 0.78,
                    }}
                  />

                  {/* Floor Shadow Ellipse */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 w-[165px] h-[26px] z-[1]"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.8) 0%, transparent 72%)',
                    }}
                  />

                  {/* Ingredients Layer BEHIND the Bottle (z-[2]) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 w-[215px] h-[195px] z-[2]"
                  >
                    {leftNote ? (
                      <div className="absolute left-0.5 bottom-3 w-[90px] h-[90px] -rotate-[8deg] transition-transform duration-300 group-hover:-translate-x-1.5 group-hover:-rotate-[12deg] drop-shadow-[0_10px_14px_rgba(0,0,0,0.58)]">
                        <IngredientArtwork noteName={leftNote} noteIndex={0} className="w-full h-full" />
                      </div>
                    ) : (
                      <div
                        className="absolute left-2 bottom-4 w-[76px] h-[76px] rounded-full -rotate-[8deg] opacity-40"
                        style={{
                          background: `radial-gradient(circle, ${palette.primaryGlow} 0%, transparent 72%)`,
                        }}
                      />
                    )}

                    {rightNote ? (
                      <div className="absolute right-0.5 bottom-3.5 w-[90px] h-[90px] rotate-[8deg] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:rotate-[12deg] drop-shadow-[0_10px_14px_rgba(0,0,0,0.58)]">
                        <IngredientArtwork noteName={rightNote} noteIndex={1} className="w-full h-full" />
                      </div>
                    ) : (
                      <div
                        className="absolute right-2 bottom-4 w-[76px] h-[76px] rounded-full rotate-[8deg] opacity-35"
                        style={{
                          background: `radial-gradient(circle, ${palette.secondaryGlow} 0%, transparent 72%)`,
                        }}
                      />
                    )}
                  </div>

                  {/* Foreground Stylized Perfume Flacon (z-[3]) */}
                  <div className="relative z-[3] h-[235px] flex items-end justify-center drop-shadow-[0_16px_22px_rgba(0,0,0,0.68)]">
                    <div className="w-[78px] h-[220px] flex flex-col items-center">
                      {/* Metallic Cap */}
                      <div
                        className="w-[34px] h-[52px] rounded-t-[4px] border-t border-white/30"
                        style={{ background: style.capGradient }}
                      />
                      {/* Collar */}
                      <div
                        className="w-[26px] h-[8px]"
                        style={{ background: style.capGradient }}
                      />
                      {/* Glass Body + Liquid Fill + Framed Gold Label */}
                      <div
                        className={`w-[78px] h-[160px] rounded-[7px] relative overflow-hidden flex flex-col items-center justify-between px-2 py-4 border transition-colors ${
                          isSelected
                            ? 'border-[#d4af37] ring-2 ring-[#d4af37]/45'
                            : 'border-white/20 group-hover:border-white/40'
                        }`}
                        style={{
                          background: style.bodyGradient,
                          boxShadow: 'inset 0 0 18px rgba(255,255,255,0.14)',
                        }}
                      >
                        {/* Liquid Fill Indicator Overlay */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 opacity-35"
                          style={{
                            height: `${fillPct}%`,
                            background: `linear-gradient(to top, ${bottle.tint} 0%, transparent 100%)`,
                          }}
                        />

                        {/* Framed Plaque Label */}
                        <div
                          className="relative z-10 w-full px-1.5 py-2 border text-center bg-black/30"
                          style={{ borderColor: style.labelBorder }}
                        >
                          <div
                            className="text-[9px] font-bold tracking-[0.12em] uppercase truncate"
                            style={{ color: style.labelText }}
                          >
                            {bottle.house}
                          </div>
                          <div className="text-[10px] font-semibold text-white leading-tight line-clamp-2 mt-0.5">
                            {bottle.name}
                          </div>
                        </div>

                        <div className="relative z-10 text-[9px] font-mono tracking-[0.12em] uppercase text-white/85">
                          {bottle.concentration}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subtle Base-Note Accent in Front of Bottle Foot (z-[4]) */}
                  {frontNote && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-6 bottom-1 w-[54px] h-[54px] z-[4] transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_8px_10px_rgba(0,0,0,0.68)]"
                    >
                      <IngredientArtwork noteName={frontNote} noteIndex={2} className="w-full h-full" />
                    </div>
                  )}
                </div>

                {/* Fragrance Caption & Metadata Below Stage */}
                <div className="w-full max-w-[235px]">
                  <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 truncate">
                    {bottle.house} · {bottle.segment}
                  </div>
                  <h3 className="text-base font-bold uppercase tracking-tight text-white mt-0.5 truncate">
                    {bottle.name}
                  </h3>
                  <p className="text-xs text-[#cfd8e3]/75 mt-1 truncate">
                    {bottle.notes.length > 0
                      ? bottle.notes.slice(0, 3).join(' · ')
                      : bottle.matrixSeason || 'Noten niet in Excel-bron'}
                  </p>

                  <div
                    className={`mt-3 inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors ${
                      isSelected
                        ? 'text-[#d4af37] font-semibold'
                        : 'text-[#cfd8e3]/75 group-hover:text-white'
                    }`}
                  >
                    <span>{isSelected ? 'Geselecteerd in Lab' : 'Selecteer in 3D'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
