import React, { useState } from 'react';
import { Download, LayoutGrid, RotateCcw, Search, Sparkles, Star } from 'lucide-react';
import { Fragrance, FragranceStatus } from '../types/fragrance';
import { CollectionShowcaseSection } from './CollectionShowcaseSection';

interface CatalogSidebarProps {
  bottles: Fragrance[];
  selectedId: string;
  onSelectBottle: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  segmentFilter: string;
  onSegmentFilterChange: (seg: string) => void;
  concFilter: string;
  onConcFilterChange: (conc: string) => void;
  provenanceFilter: string;
  onProvenanceFilterChange: (prov: string) => void;
  onExportCSV: () => void;
  onResetCustom: () => void;
}

const SEGMENT_OPTIONS = [
  { key: 'Alle', label: 'Alle' },
  { key: 'Mijn Collectie', label: 'Collectie' },
  { key: 'Designer', label: 'Designer' },
  { key: 'Niche', label: 'Niche' },
  { key: 'Arabisch / Dupe', label: 'Dupe' },
];

const CONC_OPTIONS = ['Alle', 'EDT', 'EDP', 'Parfum', 'Elixir', 'Extrait'];

const PROVENANCE_OPTIONS = [
  { key: 'Alle', label: 'Alle bronnen' },
  { key: 'excel', label: 'Excel Matrix' },
  { key: 'scentlab', label: 'SCENTLAB DB' },
  { key: 'custom', label: 'Eigen' },
];

const STATUS_OPTIONS: Array<{ key: 'ALL' | FragranceStatus; label: string }> = [
  { key: 'ALL', label: 'Alle statussen' },
  { key: 'OWNED', label: 'Owned' },
  { key: 'TESTED_WIN', label: 'Tested Win' },
  { key: 'WISHLIST', label: 'Wishlist' },
  { key: 'CATALOG', label: 'Catalog' },
];

export const CatalogSidebar: React.FC<CatalogSidebarProps> = ({
  bottles,
  selectedId,
  onSelectBottle,
  searchQuery,
  onSearchChange,
  segmentFilter,
  onSegmentFilterChange,
  concFilter,
  onConcFilterChange,
  provenanceFilter,
  onProvenanceFilterChange,
  onExportCSV,
  onResetCustom,
}) => {
  const [vitrineView, setVitrineView] = useState<'grid' | 'collection'>('grid');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FragranceStatus>('ALL');
  const catalogBottles = bottles.filter((b) => !b.isPartnerOnly);

  const filtered = catalogBottles.filter((f) => {
    const resolvedStatus: FragranceStatus = f.status || (f.owned ? 'OWNED' : 'CATALOG');
    if (statusFilter !== 'ALL' && resolvedStatus !== statusFilter) return false;
    if (segmentFilter === 'Mijn Collectie' && !f.owned) return false;
    if (
      segmentFilter !== 'Alle' &&
      segmentFilter !== 'Mijn Collectie' &&
      !f.segment.toLowerCase().includes(segmentFilter.toLowerCase())
    ) {
      return false;
    }

    if (
      concFilter !== 'Alle' &&
      !f.concentration.toLowerCase().includes(concFilter.toLowerCase())
    ) {
      return false;
    }

    if (
      provenanceFilter === 'excel' &&
      f.provenance !== 'excel_matrix' &&
      f.provenance !== 'merged'
    ) {
      return false;
    }
    if (
      provenanceFilter === 'scentlab' &&
      f.provenance !== 'scentlab_db' &&
      f.provenance !== 'merged'
    ) {
      return false;
    }
    if (provenanceFilter === 'custom' && f.provenance !== 'custom') {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${f.house} ${f.name} ${f.segment} ${f.concentration} ${f.inspiredBy || ''} ${f.notes.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const provenanceLabel = (prov: Fragrance['provenance']) => {
    if (prov === 'merged') return 'Excel + DB';
    if (prov === 'excel_matrix') return 'Excel';
    if (prov === 'custom') return 'Eigen';
    return 'SCENTLAB';
  };

  return (
    <section className="studio-panel rounded-3xl p-4 sm:p-5 relative overflow-hidden">
      {/* Subtle Monochrome Boutique Architecture Backdrop */}
      <img
        src="/assets/aistudio/IMG_8779_03d29778.jpeg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-36 object-cover opacity-15 grayscale"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0C0C0C]/70 via-[#0C0C0C]/90 to-[#111111]" />
      <div className="spot-beam absolute inset-x-0 top-0 h-32" />

      {/* Header & Interactive Segment Tabs */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/70">
            01. Parfumerie-Vitrine · {filtered.length}/{catalogBottles.length}
          </div>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA]">
            Verlichte Studio Schappen
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center p-1 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20">
            <button
              type="button"
              onClick={() => setVitrineView('grid')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                vitrineView === 'grid'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>Vitrine</span>
            </button>
            <button
              type="button"
              onClick={() => setVitrineView('collection')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                vitrineView === 'collection'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Collectie</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/15">
            {SEGMENT_OPTIONS.map((seg) => {
              const active = segmentFilter === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => onSegmentFilterChange(seg.key)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'text-[#D7E2EA]/70 hover:text-[#D7E2EA]'
                  }`}
                >
                  {seg.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onExportCSV}
            title="Exporteer catalogus als CSV"
            className="p-2 rounded-full bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/25 text-[#D7E2EA]/85 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCustom}
            title="Herstel standaardcollectie"
            className="p-2 rounded-full bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/25 text-[#D7E2EA]/85 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search, Concentration Select, Status & Provenance Bar */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-3.5">
        <div className="sm:col-span-5 relative">
          <Search className="w-3.5 h-3.5 text-[#BBCCD7]/55 absolute left-3.5 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Zoek op merk, geur, DNA of noot..."
            className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/20 focus:border-[#D7E2EA]/60 rounded-full pl-9 pr-4 py-1.5 text-xs text-[#D7E2EA] placeholder-[#BBCCD7]/40 outline-none transition"
          />
        </div>

        <div className="sm:col-span-2">
          <select
            value={concFilter}
            onChange={(e) => onConcFilterChange(e.target.value)}
            aria-label="Filter op concentratie"
            className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/20 focus:border-[#D7E2EA]/60 rounded-full px-3 py-1.5 text-xs font-mono text-[#D7E2EA] outline-none"
          >
            {CONC_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c === 'Alle' ? 'Alle conc.' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FragranceStatus)}
            aria-label="Filter op collectie-status"
            className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/20 focus:border-[#D7E2EA]/60 rounded-full px-3 py-1.5 text-xs font-mono text-[#D7E2EA] outline-none"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={provenanceFilter}
            onChange={(e) => onProvenanceFilterChange(e.target.value)}
            aria-label="Filter op gegevensbron"
            className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/20 focus:border-[#D7E2EA]/60 rounded-full px-3 py-1.5 text-xs font-mono text-[#D7E2EA] outline-none"
          >
            {PROVENANCE_OPTIONS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Glazen Vitrine met Miniatuur-Flessen OF Collectie Showcase */}
      {vitrineView === 'collection' ? (
        <div className="relative z-10">
          <CollectionShowcaseSection
            bottles={filtered.length > 0 ? filtered : catalogBottles}
            selectedId={selectedId}
            onSelectBottle={onSelectBottle}
            compact
            title="Explore The Collection"
            subtitle="Gelaagde flaconselectie met geurnoot-ingrediënten achter de fles"
          />
        </div>
      ) : (
        <div className="relative z-10 vitrine-glass rounded-2xl p-3 overflow-hidden">
          <div className="led-strip-warm h-[2px] w-full rounded-full mb-3 opacity-85" />
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#BBCCD7]/65">
              Geen flessen gevonden voor deze selectie.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[268px] overflow-y-auto pr-1">
              {filtered.map((f) => {
                const selected = f.id === selectedId;
                const fillPct = Math.round(
                  Math.min(90, Math.max(40, (f.liquidFill || 0.72) * 100))
                );
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectBottle(f.id)}
                    className={`group text-left rounded-2xl p-2.5 border transition flex flex-col justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-white text-[#0C0C0C] border-white shadow-[0_12px_28px_rgba(0,0,0,0.65)]'
                        : 'bg-[#0C0C0C]/90 hover:bg-[#191919] border-[#D7E2EA]/16 text-[#D7E2EA]'
                    }`}
                  >
                    {/* Miniatuur flacon */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div
                        className={`w-6 h-8 rounded-md border relative overflow-hidden flex items-end justify-center shrink-0 ${
                          selected ? 'border-[#0C0C0C]/30 bg-black/5' : 'border-[#D7E2EA]/30 bg-white/5'
                        }`}
                      >
                        <div
                          className="w-full transition-all"
                          style={{
                            height: `${fillPct}%`,
                            background: f.tint,
                            opacity: 0.88,
                          }}
                        />
                        <span
                          className={`absolute -top-0.5 w-2.5 h-1.5 rounded-t-sm ${
                            selected ? 'bg-[#0C0C0C]/80' : 'bg-[#D7E2EA]/80'
                          }`}
                        />
                      </div>

                      <div className="flex items-center gap-1 min-w-0">
                        {f.owned && (
                          <Star
                            className={`w-3 h-3 shrink-0 ${
                              selected ? 'fill-[#0C0C0C] text-[#0C0C0C]' : 'fill-[#BBCCD7] text-[#BBCCD7]'
                            }`}
                          />
                        )}
                        <span
                          className={`text-[10px] font-mono truncate ${
                            selected ? 'text-[#0C0C0C]/80 font-semibold' : 'text-[#BBCCD7]/85'
                          }`}
                        >
                          {f.concentration}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-mono uppercase tracking-wider truncate ${
                          selected ? 'text-[#0C0C0C]/65' : 'text-[#BBCCD7]/65'
                        }`}
                      >
                        {f.house}
                      </div>
                      <div className="text-xs font-semibold truncate">{f.name}</div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 truncate tabular-nums ${
                          selected ? 'text-[#0C0C0C]/65' : 'text-[#D7E2EA]/55'
                        }`}
                      >
                        {f.status === 'TESTED_WIN'
                          ? 'WIN'
                          : provenanceLabel(f.provenance)}{' '}
                        · {f.priceInfo ? f.priceInfo : f.heaviness !== null ? `${f.heaviness}/10` : 'Onbekend'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          <div className="walnut-shelf h-2 rounded-b-xl mt-3" />
        </div>
      )}
    </section>
  );
};
