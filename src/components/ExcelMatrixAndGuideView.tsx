import React, { useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import {
  CONCENTRATION_STANDARDS,
  EXCEL_LAYERING_GUIDE,
  EXCEL_MATRIX_BASES,
} from '../data/excelDatabase';

interface ExcelMatrixAndGuideViewProps {
  mode: 'matrix' | 'concentration';
  onOpenBottleInLab: (id: string) => void;
}

export const ExcelMatrixAndGuideView: React.FC<ExcelMatrixAndGuideViewProps> = ({
  mode,
  onOpenBottleInLab,
}) => {
  const [matrixQuery, setMatrixQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('Alle');

  const segments = ['Alle', 'Designer', 'Niche / Luxe', 'Kleine Niche', 'Arabisch / Dupe', 'Arabisch / Boutique'];

  const filteredRows = EXCEL_MATRIX_BASES.filter((row) => {
    if (segmentFilter !== 'Alle' && row.segment !== segmentFilter) return false;
    if (matrixQuery.trim()) {
      const q = matrixQuery.trim().toLowerCase();
      const pairingsText = row.matrixPairings.map((p) => `${p.sourceText} ${p.reason}`).join(' ');
      const hay = `${row.house} ${row.name} ${row.segment} ${row.concentration} ${pairingsText} ${row.matrixSeason}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (mode === 'concentration') {
    return (
      <div className="max-w-[1560px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
        <section className="studio-panel rounded-3xl p-6 md:p-8">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75">
            Performance &amp; Concentratiegids
          </div>
          <h1 className="hero-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-none mt-2">
            Concentratie &amp; Performance
          </h1>
          <p className="text-xs sm:text-sm text-[#BBCCD7]/85 mt-3 max-w-3xl leading-relaxed">
            Concentraties (EDC, EDT, EDP, Parfum, Extrait de Parfum) worden in SCENTLAB nooit uitsluitend op basis van het oliepercentage beoordeeld. Projectie, sillage, levensduur, intensiteit en ontwikkeling op de huid zijn afzonderlijke prestatiedimensies.
          </p>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#D7E2EA]/20 font-mono text-[#BBCCD7]">
                  <th className="py-2.5 pr-4">Concentratie</th>
                  <th className="py-2.5 pr-4">Olie-indicatie</th>
                  <th className="py-2.5 pr-4">Projectie</th>
                  <th className="py-2.5 pr-4">Sillage</th>
                  <th className="py-2.5 pr-4">Levensduur</th>
                  <th className="py-2.5">Huidontwikkeling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D7E2EA]/12">
                {CONCENTRATION_STANDARDS.map((c) => (
                  <tr key={c.code} className="align-top hover:bg-[#D7E2EA]/[0.04] transition">
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-[#D7E2EA]">{c.code}</div>
                      <div className="text-[#646973]">{c.fullName}</div>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[#BBCCD7] whitespace-nowrap tabular-nums">
                      {c.oilRange}
                    </td>
                    <td className="py-3.5 pr-4 text-[#D7E2EA]/85 min-w-[180px]">{c.projectionNote}</td>
                    <td className="py-3.5 pr-4 text-[#D7E2EA]/85 min-w-[180px]">{c.sillageNote}</td>
                    <td className="py-3.5 pr-4 text-[#D7E2EA]/85 min-w-[170px]">{c.longevityNote}</td>
                    <td className="py-3.5 text-[#D7E2EA]/85 min-w-[200px]">{c.skinBehavior}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Crisp White Contrast Band matching the Editorial Showcase Capabilities Section */}
        <section className="studio-contrast-band rounded-3xl sm:rounded-[40px] px-6 py-10 md:px-10 md:py-12 shadow-2xl">
          <div className="flex flex-wrap items-end justify-between gap-3 pb-6 border-b border-[#0C0C0C]/15">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0C0C0C]/60">
                Excel-bron · 7 Richtlijnen
              </div>
              <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#0C0C0C] mt-1">
                Layering &amp; Concentratie Gids
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#0C0C0C]/70 max-w-md">
              Alle 7 richtlijnen letterlijk overgenomen uit het tabblad &ldquo;Layering &amp; Concentratie Gids&rdquo;.
            </p>
          </div>

          <div className="divide-y divide-[#0C0C0C]/12 mt-2">
            {EXCEL_LAYERING_GUIDE.map((rule, idx) => (
              <article
                key={rule.type}
                className="py-6 flex flex-col md:flex-row md:items-start gap-4 md:gap-10"
              >
                <div className="flex items-baseline gap-4 md:w-72 shrink-0">
                  <span className="text-3xl sm:text-4xl font-black tracking-tight text-[#0C0C0C] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold uppercase tracking-wide text-[#0C0C0C]">
                      {rule.type}
                    </h3>
                    <span className="text-xs font-mono text-[#0C0C0C]/65">{rule.spray}</span>
                  </div>
                </div>

                <div className="flex-1 space-y-1.5 text-xs sm:text-sm">
                  <p className="text-[#0C0C0C] font-medium">
                    <span className="font-mono text-[#0C0C0C]/55 uppercase text-[11px] mr-1.5">
                      Volgorde:
                    </span>
                    {rule.order}
                  </p>
                  <p className="text-[#0C0C0C]/75 leading-relaxed">{rule.effect}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-[1560px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      <section className="studio-panel rounded-3xl p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#D7E2EA]/16">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75">
              Originele Excel Master Matrix
            </div>
            <h1 className="hero-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-none mt-2">
              Master Matrix
            </h1>
            <p className="text-xs sm:text-sm text-[#BBCCD7]/85 mt-3 max-w-3xl">
              Alle 46 basisrijen uit Parfum_Layering_Matrix_Alle_Huizen.xlsx met GOED-, BETER-, BEST- en GLOEDNIEUW-aanbevelingen.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#646973] absolute left-3.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={matrixQuery}
              onChange={(e) => setMatrixQuery(e.target.value)}
              placeholder="Filter matrix op huis, parfum of partner..."
              className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-full pl-10 pr-4 py-2 text-xs text-[#D7E2EA] placeholder-[#646973] outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-4 mb-5">
          {segments.map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono transition whitespace-nowrap ${
                segmentFilter === seg
                  ? 'bg-white text-[#0C0C0C] font-bold border border-white'
                  : 'bg-[#0C0C0C] text-[#BBCCD7] hover:text-[#D7E2EA] border border-[#D7E2EA]/20'
              }`}
            >
              {seg}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#D7E2EA]/20 font-mono text-[#BBCCD7]">
                <th className="py-2.5 pr-3">Huis &amp; Basisparfum</th>
                <th className="py-2.5 pr-3">GOED</th>
                <th className="py-2.5 pr-3">BETER</th>
                <th className="py-2.5 pr-3">BEST</th>
                <th className="py-2.5 pr-3">GLOEDNIEUW</th>
                <th className="py-2.5">Seizoen &amp; Inspectie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D7E2EA]/12">
              {filteredRows.map((row) => {
                const byTier = (tier: string) =>
                  row.matrixPairings.find((p) => p.tier === tier);
                return (
                  <tr key={row.id} className="align-top hover:bg-[#D7E2EA]/[0.04] transition">
                    <td className="py-3.5 pr-3 min-w-[180px]">
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#BBCCD7]">
                        {row.house}
                      </div>
                      <div className="font-bold text-[#D7E2EA] mt-0.5">{row.name}</div>
                      <div className="text-[11px] text-[#646973] font-mono mt-0.5">
                        {row.segment} · {row.concentration}
                      </div>
                    </td>
                    {(['GOED', 'BETER', 'BEST', 'GLOEDNIEUW'] as const).map((tierKey) => {
                      const item = byTier(tierKey);
                      return (
                        <td key={tierKey} className="py-3.5 pr-3 min-w-[180px] text-[#D7E2EA]/85">
                          {item ? item.sourceText : 'Onbekend'}
                        </td>
                      );
                    })}
                    <td className="py-3.5 min-w-[160px]">
                      <div className="text-[#BBCCD7]/85">{row.matrixSeason}</div>
                      <button
                        type="button"
                        onClick={() => onOpenBottleInLab(row.id)}
                        className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-mono bg-[#0C0C0C] hover:bg-white hover:text-[#0C0C0C] text-[#D7E2EA] border border-[#D7E2EA]/25 transition whitespace-nowrap"
                      >
                        <span>Open in 3D Lab</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
