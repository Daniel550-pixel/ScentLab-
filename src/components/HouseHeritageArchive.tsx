import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Compass, Layers, MapPin, Sparkles } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { HOUSE_HERITAGE_ARCHIVE, HouseHeritageProfile } from '../data/houseHeritageData';
import { ALL_LAYERING_PROFILES, LayeringRole } from '../data/middleEastLayeringSystem';
import { IngredientArtwork } from './IngredientArtwork';

interface HouseHeritageArchiveProps {
  bottles: Fragrance[];
  onOpenBottleInLab: (bottleId: string) => void;
  onLoadIntoLayering: (bottleId: string, role: LayeringRole) => void;
}

export const HouseHeritageArchive: React.FC<HouseHeritageArchiveProps> = ({
  bottles,
  onOpenBottleInLab,
  onLoadIntoLayering,
}) => {
  const [selectedHouseId, setSelectedHouseId] = useState<string>(
    HOUSE_HERITAGE_ARCHIVE[0].id
  );

  const activeHouse: HouseHeritageProfile = useMemo(
    () =>
      HOUSE_HERITAGE_ARCHIVE.find((h) => h.id === selectedHouseId) ||
      HOUSE_HERITAGE_ARCHIVE[0],
    [selectedHouseId]
  );

  const matchingBottles = useMemo(() => {
    return activeHouse.bottleIds
      .map((id) => ({
        fragrance: bottles.find((b) => b.id === id),
        layerProfile: ALL_LAYERING_PROFILES.find((p) => p.id === id),
      }))
      .filter(
        (
          item
        ): item is {
          fragrance: Fragrance;
          layerProfile: (typeof ALL_LAYERING_PROFILES)[number] | undefined;
        } => Boolean(item.fragrance)
      );
  }, [activeHouse, bottles]);

  return (
    <div
      className="min-h-screen transition-[background] duration-700"
      style={{
        background:
          'radial-gradient(circle at 50% 18%, #0b2447 0%, #051326 62%, #030a16 100%)',
      }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/12">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#f4d97c] flex items-center gap-2">
              <Compass className="w-3.5 h-3.5" />
              <span>House & Line Heritage Archive · UAE & European Lineage</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-medium uppercase tracking-[0.06em] text-white mt-2">
              Parfumhuizen & Lijn-DNA
            </h1>
            <p className="text-xs sm:text-sm text-[#cfd8e3]/75 max-w-2xl mt-2">
              Verken de herkomst, flacon-architectuur en olfactorische afkomst achter het{' '}
              <strong className="text-white font-medium">Base-Heavy + Top-Lift</strong> systeem en open bijbehorende flacons direct in 3D of 4D Layering.
            </p>
          </div>
          <div className="text-[11px] font-mono text-[#cfd8e3]/65 uppercase tracking-widest">
            {HOUSE_HERITAGE_ARCHIVE.length} Gearchiveerde Divisies · {matchingBottles.length} Actieve Flacons
          </div>
        </header>

        {/* Interactive House Selector Strip */}
        <section
          aria-label="Parfumhuis selector"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {HOUSE_HERITAGE_ARCHIVE.map((house) => {
            const selected = house.id === activeHouse.id;
            return (
              <button
                key={house.id}
                type="button"
                onClick={() => setSelectedHouseId(house.id)}
                className={`text-left rounded-2xl p-5 transition-all duration-300 cursor-pointer relative ${
                  selected
                    ? 'optical-instrument border-white/30 -translate-y-0.5'
                    : 'optical-well opacity-80 hover:opacity-100 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: house.accentColor,
                      boxShadow: selected ? `0 0 12px ${house.accentColor}` : undefined,
                    }}
                  />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#cfd8e3]/70">
                    {house.bottleIds.length} Flacons
                  </span>
                </div>
                <h2 className="text-base font-semibold text-white leading-snug">
                  {house.name}
                </h2>
                <p className="text-[11px] text-[#cfd8e3]/70 mt-1 line-clamp-2 leading-relaxed">
                  {house.subtitle}
                </p>
                <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1.5 text-[10px] font-mono text-[#cfd8e3]/75">
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: house.accentColor }} />
                  <span className="truncate">{house.origin}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Highlighted Matching Bottles for Selected House */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-white/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd]">
                Gemarkeerde 3D Collectie-Matches
              </span>
              <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-0.5">
                Flacons van {activeHouse.name}
              </h3>
            </div>
            <span className="text-xs font-mono text-[#cfd8e3]/65">
              Klik om direct in 3D Lab of 4D Layering te laden
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {matchingBottles.map(({ fragrance, layerProfile }, idx) => {
              const role: LayeringRole = layerProfile?.role || 'base_anchor';
              const tint = fragrance.tint || activeHouse.accentColor;
              return (
                <div
                  key={fragrance.id}
                  className="optical-well rounded-2xl p-4 flex flex-col justify-between gap-4 border border-white/10 hover:border-white/25 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className="text-[10px] font-mono uppercase tracking-wider"
                        style={{ color: role === 'top_lift' ? '#bae6fd' : '#f4d97c' }}
                      >
                        {role === 'top_lift' ? 'Top-Lift' : 'Base Anchor'}
                      </span>
                      <span className="text-[10px] font-mono text-[#cfd8e3]/70">
                        {fragrance.concentration}
                      </span>
                    </div>

                    <div className="relative h-20 flex items-center justify-center mb-3">
                      <div
                        aria-hidden="true"
                        className="w-20 h-20 rounded-full opacity-55"
                        style={{
                          background: `radial-gradient(circle, ${tint}55 0%, transparent 72%)`,
                        }}
                      />
                      <IngredientArtwork
                        noteName={fragrance.notes[0] || 'amber'}
                        noteIndex={idx}
                        className="w-14 h-14 absolute drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]"
                      />
                    </div>

                    <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#cfd8e3]/70">
                      {fragrance.house}
                    </div>
                    <div className="text-base font-semibold text-white mt-0.5">
                      {fragrance.name}
                    </div>
                    <p className="text-[11px] text-[#cfd8e3]/75 mt-1.5 leading-relaxed">
                      {fragrance.notes.slice(0, 5).join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadIntoLayering(fragrance.id, role)}
                      className="flex-1 px-3 py-2 rounded-lg bg-white text-[#051326] text-[11px] font-semibold font-mono uppercase tracking-wider hover:bg-[#d7e2ea] transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>4D Layer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBottleInLab(fragrance.id)}
                      className="px-3 py-2 rounded-lg optical-instrument text-[11px] font-mono text-[#cfd8e3] hover:text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>3D Lab</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Split-View: House DNA (Left) | Line Lineage & Inspiration Map (Right) */}
        <section className="optical-instrument rounded-3xl p-6 sm:p-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 items-start">
            {/* Left Split: House DNA */}
            <div className="lg:col-span-5 lg:pr-8 relative lg:after:content-[''] lg:after:absolute lg:after:right-0 lg:after:top-[2%] lg:after:h-[96%] lg:after:w-px lg:after:bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,0.16)_12%,rgba(255,255,255,0.16)_88%,transparent)]">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.24em] text-[#f4d97c] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>House DNA · Herkomst & Materiaal</span>
              </div>
              <h2 className="text-2xl font-medium uppercase tracking-wider text-white">
                {activeHouse.name}
              </h2>
              <p className="text-xs font-mono text-[#bae6fd]/80 mt-1">
                {activeHouse.founded} · {activeHouse.origin}
              </p>

              <div className="mt-6 space-y-4">
                <div className="optical-well rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#f4d97c]/85 mb-1.5">
                    Huisidentiteit & Positionering
                  </div>
                  <p className="text-xs sm:text-sm text-[#cfd8e3]/90 leading-relaxed">
                    {activeHouse.houseDna.overview}
                  </p>
                </div>

                <div className="optical-well rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#bae6fd]/85 mb-1.5">
                    Flacon-Architectuur & Tactiliteit
                  </div>
                  <p className="text-xs sm:text-sm text-[#cfd8e3]/85 leading-relaxed">
                    {activeHouse.houseDna.bottleArchitecture}
                  </p>
                </div>

                <div className="optical-well rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-white/80 mb-1.5">
                    Olieconcentratie & Thermisch Gedrag
                  </div>
                  <p className="text-xs sm:text-sm text-[#cfd8e3]/85 leading-relaxed">
                    {activeHouse.houseDna.oilPhilosophy}
                  </p>
                </div>

                <div className="pt-2">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#cfd8e3]/65 mb-2.5">
                    Kernpijlers
                  </div>
                  <ul className="space-y-2">
                    {activeHouse.houseDna.craftPillars.map((pillar) => (
                      <li
                        key={pillar}
                        className="flex items-start gap-2.5 text-xs text-[#cfd8e3]/85 leading-relaxed"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: activeHouse.accentColor }}
                        />
                        <span>{pillar}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Right Split: Line Lineage & Inspiration Map */}
            <div className="lg:col-span-7 lg:pl-8">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.24em] text-[#bae6fd] mb-2">
                <Layers className="w-3.5 h-3.5" />
                <span>Line Lineage & Inspiration Map</span>
              </div>
              <h2 className="text-2xl font-medium uppercase tracking-wider text-white">
                Lijn-Evolutie & Laagfunctie
              </h2>
              <p className="text-xs sm:text-sm text-[#cfd8e3]/80 mt-2 leading-relaxed">
                {activeHouse.lineageMap.summary}
              </p>

              <div className="mt-6 space-y-4">
                {activeHouse.lineageMap.lines.map((line) => (
                  <article
                    key={line.lineName}
                    className="optical-well rounded-2xl p-5 border border-white/10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                      <h3 className="text-base font-semibold text-white">{line.lineName}</h3>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#f4d97c]">
                        {line.roleBadge}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3.5 text-xs leading-relaxed">
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#bae6fd]/80 mb-1">
                          Olfactorische Afkomst
                        </div>
                        <p className="text-[#cfd8e3]/85">{line.olfactoryLineage}</p>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#f4d97c]/80 mb-1">
                          Inspiratie & Laag-Rol
                        </div>
                        <p className="text-[#cfd8e3]/85">{line.inspirationContext}</p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/8 flex flex-wrap gap-2.5">
                      {line.keyBottles.map((kb) => (
                        <button
                          key={kb.bottleId}
                          type="button"
                          onClick={() =>
                            kb.layerRole
                              ? onLoadIntoLayering(kb.bottleId, kb.layerRole)
                              : onOpenBottleInLab(kb.bottleId)
                          }
                          className="optical-instrument rounded-xl px-3.5 py-2 text-left hover:border-white/30 transition cursor-pointer flex items-center gap-3"
                        >
                          <div>
                            <div className="text-xs font-semibold text-white">
                              {kb.label}
                            </div>
                            <div className="text-[10px] font-mono text-[#cfd8e3]/70">
                              {kb.noteSummary}
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#bae6fd] shrink-0" />
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
