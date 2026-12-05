import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, Layers, MapPin, Search, Sparkles } from 'lucide-react';
import { Fragrance, FragranceStatus } from '../types/fragrance';
import { HOUSE_HERITAGE_ARCHIVE, HouseHeritageProfile } from '../data/houseHeritageData';
import { LayeringRole, getProfileForBottle } from '../data/middleEastLayeringSystem';
import { IngredientArtwork } from './IngredientArtwork';
import { UnifiedCausticStage3D } from './UnifiedCausticStage3D';

interface HouseHeritageArchiveProps {
  bottles: Fragrance[];
  onOpenBottleInLab: (bottleId: string) => void;
  onLoadIntoLayering: (bottleId: string, role: LayeringRole) => void;
  onCycleBottleStatus?: (bottleId: string) => void;
}

function getBottleStatus(b: Fragrance): FragranceStatus {
  if (b.status) return b.status;
  return b.owned ? 'OWNED' : 'CATALOG';
}

function statusPillClasses(status: FragranceStatus): string {
  switch (status) {
    case 'OWNED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
    case 'TESTED_WIN':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
    case 'WISHLIST':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    default:
      return 'bg-white/[0.05] text-[#9FB2C9] border-white/15';
  }
}

export const HouseHeritageArchive: React.FC<HouseHeritageArchiveProps> = ({
  bottles,
  onOpenBottleInLab,
  onLoadIntoLayering,
  onCycleBottleStatus,
}) => {
  const [selectedHouseId, setSelectedHouseId] = useState<string>(
    HOUSE_HERITAGE_ARCHIVE[0].id
  );
  const [bottleSearch, setBottleSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | LayeringRole>('all');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FragranceStatus>('ALL');

  const activeHouse: HouseHeritageProfile = useMemo(
    () =>
      HOUSE_HERITAGE_ARCHIVE.find((h) => h.id === selectedHouseId) ||
      HOUSE_HERITAGE_ARCHIVE[0],
    [selectedHouseId]
  );

  const matchingBottles = useMemo(() => {
    return activeHouse.bottleIds
      .map((id) => {
        const fragrance = bottles.find((b) => b.id === id);
        if (!fragrance) return null;
        const rawRole = fragrance.layerRole;
        const role: LayeringRole =
          rawRole === 'base_anchor' || rawRole === 'top_lift'
            ? rawRole
            : fragrance.temp === 'Fris'
            ? 'top_lift'
            : 'base_anchor';
        return {
          fragrance,
          role,
          layerProfile: getProfileForBottle(fragrance, role),
        };
      })
      .filter(
        (
          item
        ): item is {
          fragrance: Fragrance;
          role: LayeringRole;
          layerProfile: ReturnType<typeof getProfileForBottle>;
        } => Boolean(item)
      );
  }, [activeHouse, bottles]);

  const visibleBottles = useMemo(() => {
    const q = bottleSearch.trim().toLowerCase();
    return matchingBottles.filter(({ fragrance, role }) => {
      if (roleFilter !== 'all' && role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && getBottleStatus(fragrance) !== statusFilter) return false;
      if (!q) return true;
      return (
        fragrance.name.toLowerCase().includes(q) ||
        fragrance.house.toLowerCase().includes(q) ||
        (fragrance.inspiredBy || '').toLowerCase().includes(q) ||
        fragrance.notes.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [matchingBottles, bottleSearch, roleFilter, statusFilter]);

  const [previewBottleId, setPreviewBottleId] = useState<string>(
    matchingBottles[0]?.fragrance.id || ''
  );

  useEffect(() => {
    setBottleSearch('');
    setRoleFilter('all');
    setStatusFilter('ALL');
  }, [selectedHouseId]);

  useEffect(() => {
    if (!matchingBottles.some((m) => m.fragrance.id === previewBottleId)) {
      setPreviewBottleId(matchingBottles[0]?.fragrance.id || '');
    }
  }, [matchingBottles, previewBottleId]);

  const activePreviewEntry = useMemo(
    () =>
      matchingBottles.find((m) => m.fragrance.id === previewBottleId) ||
      matchingBottles[0] ||
      null,
    [matchingBottles, previewBottleId]
  );

  return (
    <div
      className="min-h-screen transition-[background] duration-700"
      style={{
        background:
          'radial-gradient(circle at 50% 16%, #0D1322 0%, #080C16 62%, #050811 100%)',
      }}
    >
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 py-8 sm:py-10 flex flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/12">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#D4AF37] flex items-center gap-2">
              <Compass className="w-3.5 h-3.5" />
              <span>House &amp; Line Heritage Archive · Olfactory DNA &amp; Extraits</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white mt-2">
              Parfumhuizen &amp; Lijn-DNA
            </h1>
            <p className="text-xs sm:text-sm text-[#cfd8e3]/75 max-w-2xl mt-2">
              Verken herkomst, flacon-architectuur en inspiratie-DNA van French Avenue, Lattafa, Arabiyat, Mykonos Extraits en Afnan—volledig geclassificeerd op concentratie en layering-rol zonder retail-genderlabels.
            </p>
          </div>
          <div className="text-[11px] font-mono text-[#cfd8e3]/65 uppercase tracking-widest">
            {HOUSE_HERITAGE_ARCHIVE.length} Gearchiveerde Divisies · {matchingBottles.length} Flacons in Huis
          </div>
        </header>

        {/* Interactive House Selector Strip */}
        <section
          aria-label="Parfumhuis selector"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
        >
          {HOUSE_HERITAGE_ARCHIVE.map((house) => {
            const selected = house.id === activeHouse.id;
            return (
              <button
                key={house.id}
                type="button"
                onClick={() => setSelectedHouseId(house.id)}
                className={`text-left rounded-2xl p-4 transition-all duration-300 cursor-pointer relative ${
                  selected
                    ? 'optical-instrument border-[#D4AF37]/45 -translate-y-0.5'
                    : 'optical-well opacity-80 hover:opacity-100 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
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
                <h2 className="text-sm font-semibold text-white leading-snug">
                  {house.name}
                </h2>
                <p className="text-[11px] text-[#cfd8e3]/70 mt-1 line-clamp-2 leading-relaxed">
                  {house.subtitle}
                </p>
                <div className="mt-3 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[10px] font-mono text-[#cfd8e3]/75">
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: house.accentColor }} />
                  <span className="truncate">{house.origin}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Highlighted Matching Bottles for Selected House */}
        <section className="optical-instrument rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 mb-5 border-b border-white/10">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd]">
                3D Collectie-Matches &amp; DNA Mapping
              </span>
              <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-0.5">
                Flacons van {activeHouse.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {matchingBottles.length > 5 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#cfd8e3]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={bottleSearch}
                    onChange={(e) => setBottleSearch(e.target.value)}
                    placeholder="Zoek naam, noot of DNA..."
                    aria-label="Zoek flacons in dit parfumhuis"
                    className="pl-8 pr-3 py-1.5 rounded-lg bg-[#080C16] border border-white/15 text-xs text-white placeholder:text-[#cfd8e3]/45 focus:outline-none focus:border-[#BAE6FD] w-52"
                  />
                </div>
              )}

              <div className="inline-flex items-center p-0.5 rounded-lg optical-well gap-0.5">
                {[
                  { key: 'all', label: 'Alle' },
                  { key: 'base_anchor', label: 'Base Anchor' },
                  { key: 'top_lift', label: 'Top-Lift' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRoleFilter(opt.key as 'all' | LayeringRole)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-mono transition cursor-pointer ${
                      roleFilter === opt.key
                        ? 'bg-white text-[#080C16] font-semibold'
                        : 'text-[#cfd8e3]/70 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FragranceStatus)}
                aria-label="Filter op status"
                className="px-2.5 py-1.5 rounded-lg bg-[#080C16] border border-white/15 text-[11px] font-mono text-white focus:outline-none focus:border-[#BAE6FD]"
              >
                <option value="ALL">Alle statussen</option>
                <option value="OWNED">Owned</option>
                <option value="TESTED_WIN">Tested Win</option>
                <option value="WISHLIST">Wishlist</option>
                <option value="CATALOG">Catalog</option>
              </select>
            </div>
          </div>

          {/* Live 3D Caustic Preview Stage for Active Heritage House */}
          {activePreviewEntry && (
            <div className="mb-6 rounded-2xl overflow-hidden border border-white/12 bg-[#080C16]">
              <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#f4d97c]">
                  3D Studio Inspectie · {activePreviewEntry.fragrance.house} {activePreviewEntry.fragrance.name}
                  {activePreviewEntry.fragrance.inspiredBy && (
                    <span className="text-[#BAE6FD] ml-2">
                      · DNA → {activePreviewEntry.fragrance.inspiredBy}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                  {visibleBottles.slice(0, 12).map((m) => {
                    const isSel = m.fragrance.id === activePreviewEntry.fragrance.id;
                    return (
                      <button
                        key={m.fragrance.id}
                        type="button"
                        onClick={() => setPreviewBottleId(m.fragrance.id)}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono transition cursor-pointer ${
                          isSel
                            ? 'bg-white text-[#080C16] font-semibold'
                            : 'bg-white/10 text-[#cfd8e3] hover:bg-white/20'
                        }`}
                      >
                        {m.fragrance.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <UnifiedCausticStage3D
                mode="solo"
                bottle={activePreviewEntry.fragrance}
                monumentalText="SCENTLAB"
                showMonumentalText={true}
                enableOrbit={true}
                enableZoom={false}
                lightingWarmth={0.55}
                tiltDeg={14}
                backdropColorHex="#080C16"
                onBottleClick={onOpenBottleInLab}
                className="h-[340px] sm:h-[380px]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleBottles.map(({ fragrance, role }, idx) => {
              const tint = fragrance.tint || activeHouse.accentColor;
              return (
                <div
                  key={fragrance.id}
                  onClick={() => setPreviewBottleId(fragrance.id)}
                  className={`optical-well rounded-2xl p-4 flex flex-col justify-between gap-4 border transition-colors cursor-pointer ${
                    activePreviewEntry?.fragrance.id === fragrance.id
                      ? 'border-white/45'
                      : 'border-white/10 hover:border-white/25'
                  }`}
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

                    <div className="relative h-16 flex items-center justify-center mb-3">
                      <div
                        aria-hidden="true"
                        className="w-16 h-16 rounded-full opacity-55"
                        style={{
                          background: `radial-gradient(circle, ${tint}55 0%, transparent 72%)`,
                        }}
                      />
                      <IngredientArtwork
                        noteName={fragrance.notes[0] || 'amber'}
                        noteIndex={idx}
                        className="w-12 h-12 absolute drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)]"
                      />
                    </div>

                    <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#cfd8e3]/70 flex items-center justify-between gap-2">
                      <span className="truncate">{fragrance.house}</span>
                      {(() => {
                        const st = getBottleStatus(fragrance);
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCycleBottleStatus?.(fragrance.id);
                            }}
                            title="Klik om status te wisselen"
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border shrink-0 cursor-pointer ${statusPillClasses(
                              st
                            )}`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        );
                      })()}
                    </div>
                    <div className="text-base font-semibold text-white mt-0.5 leading-snug">
                      {fragrance.name}
                    </div>
                    {fragrance.inspiredBy && (
                      <div className="text-[11px] font-mono text-[#BAE6FD]/85 mt-0.5 truncate">
                        DNA → {fragrance.inspiredBy}
                      </div>
                    )}
                    {fragrance.priceInfo && (
                      <div className="text-[10px] font-mono text-[#f4d97c]/80 mt-0.5 truncate">
                        {fragrance.priceInfo}
                      </div>
                    )}
                    <p className="text-[11px] text-[#cfd8e3]/75 mt-1.5 leading-relaxed line-clamp-2">
                      {fragrance.notes.slice(0, 5).join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLoadIntoLayering(fragrance.id, role);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg bg-white text-[#080C16] text-[11px] font-semibold font-mono uppercase tracking-wider hover:bg-[#d7e2ea] transition flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Layer Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenBottleInLab(fragrance.id);
                      }}
                      className="px-3 py-2 rounded-lg optical-instrument text-[11px] font-mono text-[#cfd8e3] hover:text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <span>3D</span>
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
                <span>House DNA · Herkomst &amp; Materiaal</span>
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
                    Huisidentiteit &amp; Positionering
                  </div>
                  <p className="text-xs sm:text-sm text-[#cfd8e3]/90 leading-relaxed">
                    {activeHouse.houseDna.overview}
                  </p>
                </div>

                <div className="optical-well rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#bae6fd]/85 mb-1.5">
                    Flacon-Architectuur &amp; Tactiliteit
                  </div>
                  <p className="text-xs sm:text-sm text-[#cfd8e3]/85 leading-relaxed">
                    {activeHouse.houseDna.bottleArchitecture}
                  </p>
                </div>

                <div className="optical-well rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-white/80 mb-1.5">
                    Olieconcentratie &amp; Thermisch Gedrag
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
                <span>Line Lineage &amp; Inspiration Map</span>
              </div>
              <h2 className="text-2xl font-medium uppercase tracking-wider text-white">
                Lijn-Evolutie &amp; Laagfunctie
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
                          Inspiratie &amp; Laag-Rol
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
