import React from 'react';
import { ChevronLeft, ChevronRight, Eye, Check, Plus } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { PerfumeLineGroup, resolveBottleVisualPalette } from '../utils/perfumeLines';

interface CarouselOverlayBackdropProps {
  bottle: Fragrance;
  activeNote: string | null;
  isSettled: boolean;
}

/**
 * Sits directly BEHIND the transparent Three.js WebGL canvas (`z-0` / `z-[2]`),
 * projecting the selected bottle's chromatic scent aura and dotted orbit ring
 * directly behind the glass flacon.
 */
export const CarouselBehindBottleAura: React.FC<CarouselOverlayBackdropProps> = ({
  bottle,
  activeNote,
  isSettled,
}) => {
  const palette = resolveBottleVisualPalette(bottle);
  const activeNoteDetail = activeNote
    ? palette.noteDetails.find((n) => n.note === activeNote)
    : null;

  const coreGlowColor = activeNoteDetail?.meta.color || palette.primaryGlow;
  const secondaryGlowColor = palette.secondaryGlow;
  const tertiaryGlowColor = palette.tertiaryGlow;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Ambient Stage Vignette & Subtle Chromatic Wash */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse 68% 64% at 50% 42%, ${coreGlowColor}26 0%, ${secondaryGlowColor}14 38%, rgba(12, 12, 12, 0) 76%)`,
          opacity: isSettled ? 1 : 0.65,
        }}
      />

      {/* Primary Blurred Glow Pool Centered Behind the Bottle (screen-blended bloom) */}
      <div
        className="absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[440px] h-[290px] sm:h-[360px] rounded-full transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${coreGlowColor}88 0%, ${secondaryGlowColor}42 42%, transparent 72%)`,
          filter: 'blur(46px)',
          mixBlendMode: 'screen',
          opacity: isSettled ? 0.92 : 0.42,
          transform: `translate(-50%, -50%) scale(${isSettled ? 1 : 0.84})`,
        }}
      />

      {/* Dual Asymmetric Note Color Auras behind Left/Right Shoulders of the Bottle */}
      <div
        className="absolute left-[42%] top-[33%] -translate-x-1/2 -translate-y-1/2 w-[170px] sm:w-[220px] h-[170px] sm:h-[220px] rounded-full transition-all duration-500"
        style={{
          background: `radial-gradient(circle, ${secondaryGlowColor}6e 0%, transparent 70%)`,
          filter: 'blur(38px)',
          mixBlendMode: 'screen',
          opacity: isSettled ? 0.78 : 0.25,
        }}
      />
      <div
        className="absolute left-[58%] top-[47%] -translate-x-1/2 -translate-y-1/2 w-[170px] sm:w-[220px] h-[170px] sm:h-[220px] rounded-full transition-all duration-500"
        style={{
          background: `radial-gradient(circle, ${tertiaryGlowColor}68 0%, transparent 70%)`,
          filter: 'blur(38px)',
          mixBlendMode: 'screen',
          opacity: isSettled ? 0.72 : 0.22,
        }}
      />

      {/* Elliptical Ground Reflection Halo Directly Beneath Bottle Base */}
      <div
        className="absolute left-1/2 top-[65%] -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[340px] h-[54px] rounded-full transition-all duration-500"
        style={{
          background: `radial-gradient(closest-side, ${coreGlowColor}78 0%, ${secondaryGlowColor}26 52%, transparent 100%)`,
          filter: 'blur(14px)',
          mixBlendMode: 'screen',
          opacity: isSettled ? 0.9 : 0.35,
        }}
      />

      {/* Dotted SVG Orbit Ring Centered Behind the Selected Bottle */}
      <div
        className="absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 w-[224px] h-[224px] sm:w-[276px] sm:h-[276px] transition-all duration-500"
        style={{
          opacity: isSettled ? 1 : 0.16,
          transform: `translate(-50%, -50%) scale(${isSettled ? 1 : 0.88})`,
        }}
      >
        <svg viewBox="0 0 280 280" className="w-full h-full overflow-visible">
          <circle
            cx="140"
            cy="140"
            r="130"
            fill="none"
            stroke={palette.ringStroke}
            strokeOpacity="0.48"
            strokeWidth="1.4"
            strokeDasharray="1.4 6.8"
            strokeLinecap="round"
          />
          <circle
            cx="140"
            cy="140"
            r="102"
            fill="none"
            stroke={coreGlowColor}
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="2 9"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

interface CarouselHudForegroundProps {
  bottle: Fragrance;
  activeLine: PerfumeLineGroup;
  currentIndex: number;
  totalInLine: number;
  isSettled: boolean;
  hoveredNote: string | null;
  selectedNote: string | null;
  hoveredSideBottle: Fragrance | null;
  onHoverNote: (note: string | null) => void;
  onToggleSelectNote: (note: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onInspect3D: () => void;
  onToggleOwned?: (bottleId: string) => void;
}

interface OrbitSlotCoord {
  side: 'left' | 'right';
  xPercent: number;
  yPercent: number;
  delaySec: number;
}

const DESKTOP_ORBIT_SLOTS: OrbitSlotCoord[] = [
  { side: 'left', xPercent: 34.5, yPercent: 20.5, delaySec: 0 },
  { side: 'right', xPercent: 65.5, yPercent: 20.5, delaySec: 0.45 },
  { side: 'left', xPercent: 31.8, yPercent: 39.5, delaySec: 0.9 },
  { side: 'right', xPercent: 68.2, yPercent: 39.5, delaySec: 1.35 },
  { side: 'left', xPercent: 35.0, yPercent: 57.5, delaySec: 1.8 },
  { side: 'right', xPercent: 65.0, yPercent: 57.5, delaySec: 2.25 },
];

export const CarouselHudForeground: React.FC<CarouselHudForegroundProps> = ({
  bottle,
  activeLine,
  currentIndex,
  totalInLine,
  isSettled,
  hoveredNote,
  selectedNote,
  hoveredSideBottle,
  onHoverNote,
  onToggleSelectNote,
  onPrev,
  onNext,
  onInspect3D,
  onToggleOwned,
}) => {
  const palette = resolveBottleVisualPalette(bottle);
  const activeNote = hoveredNote || selectedNote;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
      {/* Top Row: Subtle Line Title + Side Hover Indicator + Counter */}
      <div className="px-4 sm:px-6 pt-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#BBCCD7]/75">
            Parfumlijn Selectie · {activeLine.label}
          </p>
          <p className="text-xs text-[#D7E2EA]/80 truncate mt-0.5">
            {hoveredSideBottle
              ? `Klik om te selecteren: ${hoveredSideBottle.house} — ${hoveredSideBottle.name}`
              : 'Gebruik pijltjes of klik op een zijflacon om te wisselen'}
          </p>
        </div>

        <div className="shrink-0 text-right font-mono">
          <div className="text-xs font-semibold text-[#D7E2EA] tabular-nums">
            {String(currentIndex + 1).padStart(2, '0')} / {String(totalInLine).padStart(2, '0')}
          </div>
          <div className="text-[10px] text-[#BBCCD7]/65 uppercase tracking-wider">
            {bottle.concentration}
          </div>
        </div>
      </div>

      {/* Desktop/Tablet Radial Olfactory Note Callouts Anchored Around the Dotted Orbit Ring */}
      <div
        className="hidden sm:block absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: isSettled ? 1 : 0.08,
        }}
      >
        {palette.noteDetails.length > 0 ? (
          palette.noteDetails.map((item, idx) => {
            const slot = DESKTOP_ORBIT_SLOTS[idx];
            if (!slot) return null;
            const isHighlighted = activeNote === item.note;
            const isDimmed = Boolean(activeNote && !isHighlighted);

            return (
              <button
                key={item.note}
                type="button"
                onMouseEnter={() => onHoverNote(item.note)}
                onMouseLeave={() => onHoverNote(null)}
                onClick={() => onToggleSelectNote(item.note)}
                style={{
                  left: `${slot.xPercent}%`,
                  top: `${slot.yPercent}%`,
                  transform:
                    slot.side === 'left'
                      ? 'translate(-100%, -50%)'
                      : 'translate(0%, -50%)',
                }}
                className={`pointer-events-auto absolute group cursor-pointer focus:outline-none transition-all duration-300 ${
                  isDimmed ? 'opacity-45' : 'opacity-100'
                }`}
              >
                <div
                  className={`orbit-note-bob flex items-center gap-2.5 ${
                    slot.side === 'left' ? 'flex-row text-right' : 'flex-row-reverse text-left'
                  }`}
                  style={{ animationDelay: `${slot.delaySec}s` }}
                >
                  <div>
                    <div
                      className="text-xs md:text-sm font-semibold uppercase tracking-wider leading-tight transition-colors"
                      style={{
                        color: isHighlighted ? '#FFFFFF' : '#E2ECF2',
                      }}
                    >
                      {item.meta.name}
                    </div>
                    <div className="text-[10px] font-mono text-[#BBCCD7]/70">
                      {item.meta.layer} · {item.meta.family}
                    </div>
                  </div>

                  {/* Facing Colored Note Dot Toward the Bottle */}
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 border border-white/50 transition-transform duration-200 ${
                      isHighlighted ? 'scale-150' : 'group-hover:scale-125'
                    }`}
                    style={{
                      backgroundColor: item.meta.color,
                      boxShadow: `0 0 ${isHighlighted ? '14px' : '9px'} ${item.meta.color}`,
                    }}
                  />
                </div>
              </button>
            );
          })
        ) : (
          <div
            style={{ left: '66%', top: '39%', transform: 'translate(0%, -50%)' }}
            className="absolute text-left max-w-[190px]"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                style={{
                  backgroundColor: palette.primaryGlow,
                  boxShadow: `0 0 10px ${palette.primaryGlow}`,
                }}
              />
              <div className="text-xs font-semibold uppercase tracking-wider text-[#D7E2EA]">
                {bottle.concentration} Profiel
              </div>
            </div>
            <p className="text-[10px] font-mono text-[#BBCCD7]/70 mt-0.5 pl-4">
              Geurnoten niet in Excel-bron
            </p>
          </div>
        )}
      </div>

      {/* Bottom Center Display Copy & Arrow Control Row */}
      <div className="px-4 sm:px-6 pb-4 sm:pb-5 flex flex-col items-center text-center">
        {/* Compact Note Dots Strip on Small Mobile Screens Only */}
        {palette.noteDetails.length > 0 && (
          <div
            className="sm:hidden flex flex-wrap justify-center gap-x-3 gap-y-1 mb-2 transition-opacity duration-300"
            style={{ opacity: isSettled ? 1 : 0.2 }}
          >
            {palette.noteDetails.slice(0, 4).map((item) => (
              <span
                key={item.note}
                className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#D7E2EA]"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: item.meta.color,
                    boxShadow: `0 0 6px ${item.meta.color}`,
                  }}
                />
                {item.meta.name}
              </span>
            ))}
          </div>
        )}

        <div
          className="transition-all duration-300"
          style={{
            opacity: isSettled ? 1 : 0.22,
            transform: `translateY(${isSettled ? 0 : 8}px)`,
          }}
        >
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#BBCCD7]/80">
            {bottle.house} · {bottle.segment} · {bottle.concentration}
            {bottle.heaviness !== null ? ` · Zwaarte ${bottle.heaviness}/10` : ''}
          </div>

          <h3
            className="font-black uppercase tracking-tight leading-none mt-1 text-2xl sm:text-4xl"
            style={{ color: palette.inkAccent }}
          >
            {bottle.name}
          </h3>

          <p className="text-xs text-[#D7E2EA]/80 max-w-lg mx-auto mt-1.5 truncate">
            {bottle.notes.length > 0
              ? bottle.notes.join(' · ')
              : bottle.matrixSeason || 'Concentratieprofiel uit Excel Master Matrix'}
          </p>
        </div>

        {/* Control Row: Left Circle Chevron · Primary Action Pill · Right Circle Chevron */}
        <div className="pointer-events-auto mt-3.5 flex items-center justify-center gap-4 sm:gap-8">
          <button
            type="button"
            onClick={onPrev}
            disabled={totalInLine <= 1}
            aria-label="Vorige flacon in parfumlijn"
            className="w-10 h-10 rounded-full border border-[#D7E2EA]/75 bg-[#0C0C0C]/55 hover:bg-[#D7E2EA] text-[#D7E2EA] hover:text-[#0C0C0C] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onInspect3D}
              className="studio-cta-pill px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspecteer 3D-fles</span>
            </button>

            {onToggleOwned && (
              <button
                type="button"
                onClick={() => onToggleOwned(bottle.id)}
                className={`px-3.5 py-2 rounded-full text-[11px] font-mono uppercase tracking-wider border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  bottle.owned
                    ? 'bg-[#D7E2EA] border-[#D7E2EA] text-[#0C0C0C] font-semibold'
                    : 'bg-[#0C0C0C]/75 border-[#D7E2EA]/35 text-[#D7E2EA] hover:border-[#D7E2EA]'
                }`}
              >
                {bottle.owned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">
                  {bottle.owned ? 'In Collectie' : 'Collectie'}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onNext}
            disabled={totalInLine <= 1}
            aria-label="Volgende flacon in parfumlijn"
            className="w-10 h-10 rounded-full border border-[#D7E2EA]/75 bg-[#0C0C0C]/55 hover:bg-[#D7E2EA] text-[#D7E2EA] hover:text-[#0C0C0C] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
