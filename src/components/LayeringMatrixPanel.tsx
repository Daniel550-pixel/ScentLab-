import React, { useEffect, useState } from 'react';
import { Sparkles, Star, AlertCircle, CheckCircle2, ArrowRight, Loader2, Scale, Waves, Wand2 } from 'lucide-react';
import {
  AiLayeringAnalysis,
  Fragrance,
  LayeringTierResult,
  ScentHarmonyReview,
} from '../types/fragrance';
import {
  analyzeCombination,
  analyzeOlfactoryAxes,
  computeFourTiers,
  getConcentrationPerformance,
  getNoteMeta,
} from '../utils/layeringEngine';
import { SprayProtocolHUD } from './SprayProtocolHUD';

interface LayeringMatrixPanelProps {
  bottle: Fragrance;
  allBottles: Fragrance[];
  partnerLookup: Record<string, Fragrance>;
  activePairing: LayeringTierResult | null;
  onSelectPairing: (tier: LayeringTierResult | null) => void;
  onToggleOwned: (id: string) => void;
  onSelectBottle: (id: string) => void;
}

export const LayeringMatrixPanel: React.FC<LayeringMatrixPanelProps> = ({
  bottle,
  allBottles,
  partnerLookup,
  activePairing,
  onSelectPairing,
  onToggleOwned,
  onSelectBottle,
}) => {
  const [onlyOwnedPartners, setOnlyOwnedPartners] = useState(false);
  const [preferAlgorithmic, setPreferAlgorithmic] = useState(false);
  const [highlightedNote, setHighlightedNote] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AiLayeringAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [harmonyReview, setHarmonyReview] = useState<ScentHarmonyReview | null>(null);
  const [harmonyLoading, setHarmonyLoading] = useState(false);
  const [harmonyError, setHarmonyError] = useState<string | null>(null);

  useEffect(() => {
    setHighlightedNote(null);
  }, [bottle.id]);

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
  }, [bottle.id, activePairing?.partner.id, activePairing?.tier]);

  useEffect(() => {
    setHarmonyReview(null);
    setHarmonyError(null);
  }, [bottle.id, onlyOwnedPartners, preferAlgorithmic, activePairing?.partner.id, activePairing?.tier]);

  const hasExcelPairings = Boolean(bottle.matrixPairings && bottle.matrixPairings.length > 0);

  let pool = onlyOwnedPartners ? allBottles.filter((b) => b.owned && !b.isPartnerOnly) : allBottles;
  if (onlyOwnedPartners && pool.filter((b) => b.id !== bottle.id).length < 4) {
    const extra = allBottles.filter((b) => !b.owned && !b.isPartnerOnly && b.id !== bottle.id);
    pool = [...pool, ...extra];
  }

  const tiers = computeFourTiers(
    bottle,
    pool,
    partnerLookup,
    preferAlgorithmic || (onlyOwnedPartners && !hasExcelPairings)
  );

  const axes = analyzeOlfactoryAxes(bottle);
  const perf = getConcentrationPerformance(bottle);

  const provenanceText = () => {
    if (bottle.provenance === 'merged') return 'Excel Master Matrix + SCENTLAB Database';
    if (bottle.provenance === 'excel_matrix') return 'Excel Master Matrix (bronbestand)';
    if (bottle.provenance === 'custom') return 'Eigen toegevoegde fles (lokaal opgeslagen)';
    return 'SCENTLAB Database';
  };

  const combination = activePairing ? analyzeCombination(bottle, activePairing.partner) : null;

  const runAiAnalysis = async () => {
    if (!activePairing || !combination) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/analyze-layering', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base: bottle,
          partner: activePairing.partner,
          tier: activePairing.tier,
          excelReason:
            activePairing.recommendationSource === 'excel_matrix'
              ? `${activePairing.sourceText || ''} — ${activePairing.reason}`
              : null,
          guideRule: combination.matchedGuideRule,
          localAnalysis: {
            sharedNotes: combination.sharedNotes,
            complementaryNotes: combination.complementaryNotes,
            families: combination.families,
            concentrationRelation: combination.concentrationRelation,
            expectedBalance: combination.expectedBalance,
            intensityLabel: combination.intensityLabel,
            protocol: {
              first: `${combination.protocol.first.house} ${combination.protocol.first.name}`,
              second: `${combination.protocol.second.house} ${combination.protocol.second.name}`,
              spraysFirst: combination.protocol.spraysFirst,
              spraysSecond: combination.protocol.spraysSecond,
              waitTime: combination.protocol.waitTime,
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'AI-analyse kon niet worden uitgevoerd.');
        return;
      }
      setAiAnalysis(data);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error
          ? `Netwerkfout bij AI-analyse: ${err.message}`
          : 'Verbinding met AI-server mislukt.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const runHarmonyReview = async () => {
    if (tiers.length === 0) return;
    setHarmonyLoading(true);
    setHarmonyError(null);
    try {
      const combinationsPayload = tiers.map((t) => {
        const tierCombo = analyzeCombination(bottle, t.partner);
        return {
          tier: t.tier,
          subtitle: t.subtitle,
          recommendationSource: t.recommendationSource,
          partnerHouse: t.partner.house,
          partnerName: t.partner.name,
          partnerSegment: t.partner.segment,
          partnerConcentration: t.partner.concentration,
          partnerHeaviness: t.partner.heaviness,
          partnerTemp: t.partner.temp,
          partnerNotes: t.partner.notes,
          reason: t.sourceText ? `${t.sourceText} — ${t.reason}` : t.reason,
          expectedBalance: tierCombo.expectedBalance,
          intensityLabel: tierCombo.intensityLabel,
        };
      });

      const res = await fetch('/api/scent-harmony-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base: bottle,
          activePairing:
            activePairing && combination
              ? {
                  tier: activePairing.tier,
                  partnerHouse: activePairing.partner.house,
                  partnerName: activePairing.partner.name,
                  concentrationRelation: combination.concentrationRelation,
                  expectedBalance: combination.expectedBalance,
                }
              : null,
          combinations: combinationsPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHarmonyError(data.error || 'Scent Harmony Review kon niet worden gegenereerd.');
        return;
      }
      setHarmonyReview(data);
    } catch (err: unknown) {
      setHarmonyError(
        err instanceof Error
          ? `Netwerkfout bij Scent Harmony Review: ${err.message}`
          : 'Verbinding met AI-server mislukt.'
      );
    } finally {
      setHarmonyLoading(false);
    }
  };

  const tierTextColors: Record<LayeringTierResult['color'], string> = {
    emerald: 'text-emerald-300',
    cyan: 'text-sky-300',
    amber: 'text-[#BBCCD7]',
    purple: 'text-purple-300',
  };

  const tierActiveTextColors: Record<LayeringTierResult['color'], string> = {
    emerald: 'text-emerald-700',
    cyan: 'text-sky-700',
    amber: 'text-[#0C0C0C]',
    purple: 'text-purple-700',
  };

  const tierBorderAccents: Record<LayeringTierResult['color'], string> = {
    emerald: 'border-emerald-400/35 hover:border-emerald-300/70 bg-[#0C0C0C]/90',
    cyan: 'border-sky-400/35 hover:border-sky-300/70 bg-[#0C0C0C]/90',
    amber: 'border-[#BBCCD7]/40 hover:border-[#D7E2EA]/80 bg-[#0C0C0C]/90',
    purple: 'border-purple-400/35 hover:border-purple-300/70 bg-[#0C0C0C]/90',
  };

  const groupedNotes = {
    Top: bottle.notes.filter((n, i) => getNoteMeta(n, i).layer === 'Top'),
    Hart: bottle.notes.filter((n, i) => getNoteMeta(n, i).layer === 'Hart'),
    Basis: bottle.notes.filter((n, i) => getNoteMeta(n, i).layer === 'Basis'),
  };

  const highlightedMeta = highlightedNote
    ? getNoteMeta(highlightedNote, Math.max(0, bottle.notes.indexOf(highlightedNote)))
    : null;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Selected Perfume Studio HUD Card */}
      <section className="studio-panel rounded-3xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#D7E2EA]/16">
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/80">
              <span>{bottle.house}</span>
              <span aria-hidden="true"> · </span>
              <span>{bottle.segment}</span>
              <span aria-hidden="true"> · </span>
              <span className="text-[#D7E2EA] font-semibold">{bottle.concentration}</span>
              <span aria-hidden="true"> · </span>
              <span>{bottle.season || bottle.matrixSeason || 'Seizoen onbekend'}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-[#D7E2EA] mt-1">
              {bottle.name}
            </h2>
            <div className="text-[11px] font-mono text-[#646973] mt-1 tabular-nums">
              Bron: <span className="text-[#BBCCD7]">{provenanceText()}</span> · Zwaarte:{' '}
              <span className="text-[#D7E2EA]">
                {bottle.heaviness !== null ? `${bottle.heaviness}/10` : 'Onbekend'}
              </span>{' '}
              ({bottle.temp})
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleOwned(bottle.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition shrink-0 flex items-center gap-1.5 whitespace-nowrap ${
              bottle.owned
                ? 'bg-white text-[#0C0C0C] border-white font-semibold'
                : 'bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 text-[#D7E2EA] border-[#D7E2EA]/30'
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                bottle.owned ? 'fill-[#0C0C0C] text-[#0C0C0C]' : 'text-[#BBCCD7]'
              }`}
            />
            <span>{bottle.owned ? 'In collectie' : 'Aan collectie toevoegen'}</span>
          </button>
        </div>

        {/* Clickable Olfactory Notes + Pyramid */}
        <div className="mt-4 pb-4 border-b border-[#D7E2EA]/16">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
              01. Geurprofiel &amp; notenpiramide
            </span>
            {highlightedMeta && highlightedNote && (
              <span className="text-[11px] font-mono text-[#D7E2EA]">
                {highlightedNote} · {highlightedMeta.layer}-noot ({highlightedMeta.family})
              </span>
            )}
          </div>

          {bottle.notes.length === 0 ? (
            <p className="text-xs text-[#BBCCD7]/70 leading-relaxed py-1">
              Onbekend — voor deze rij staan in het Excel-bronbestand geen individuele geurnoten vermeld; SCENTLAB vult ontbrekende noten niet fictief aan.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {bottle.notes.map((n, idx) => {
                  const meta = getNoteMeta(n, idx);
                  const active = highlightedNote === n;
                  return (
                    <button
                      key={`${n}-${idx}`}
                      type="button"
                      onClick={() => setHighlightedNote(active ? null : n)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 transition ${
                        active
                          ? 'bg-white border-white text-[#0C0C0C] font-semibold'
                          : 'bg-[#0C0C0C] hover:border-[#D7E2EA]/50 border-[#D7E2EA]/20 text-[#D7E2EA]'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{n}</span>
                      <span
                        className={`text-[10px] font-mono ${
                          active ? 'text-[#0C0C0C]/70' : 'text-[#646973]'
                        }`}
                      >
                        {meta.layer}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] bg-[#0C0C0C] rounded-2xl p-3 border border-[#D7E2EA]/16">
                <div>
                  <span className="font-mono text-[#BBCCD7]">Top: </span>
                  <span className="text-[#D7E2EA]/90">
                    {groupedNotes.Top.length ? groupedNotes.Top.join(', ') : 'Niet vermeld'}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[#BBCCD7]">Hart: </span>
                  <span className="text-[#D7E2EA]/90">
                    {groupedNotes.Hart.length ? groupedNotes.Hart.join(', ') : 'Niet vermeld'}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[#BBCCD7]">Basis: </span>
                  <span className="text-[#D7E2EA]/90">
                    {groupedNotes.Basis.length ? groupedNotes.Basis.join(', ') : 'Niet vermeld'}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Olfactory Axes + Concentration & Performance */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          {/* 6 Olfactory Axes */}
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 mb-2.5">
              02. Profielassen {axes.known ? '(uit bronnoten)' : '(Onbekend)'}
            </div>
            {axes.known ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                {[
                  { label: 'Zoetheid', val: axes.zoetheid },
                  { label: 'Frisheid', val: axes.frisheid },
                  { label: 'Donkerte', val: axes.donkerte },
                  { label: 'Warmte', val: axes.warmte },
                  { label: 'Hout', val: axes.hout },
                  { label: 'Oud', val: axes.oud },
                ].map((axis) => (
                  <div key={axis.label}>
                    <div className="flex justify-between font-mono text-[11px] mb-1 tabular-nums">
                      <span className="text-[#BBCCD7]/80">{axis.label}</span>
                      <span className="text-[#D7E2EA] font-semibold">{axis.val}/10</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0C0C0C] rounded-full overflow-hidden border border-[#D7E2EA]/16">
                      <div
                        className="h-full bg-gradient-to-r from-[#646973] to-[#BBCCD7] rounded-full"
                        style={{ width: `${(axis.val ?? 0) * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs font-mono text-[#646973]">
                Zoetheid · Frisheid · Donkerte · Warmte · Hout · Oud: Onbekend
              </div>
            )}
          </div>

          {/* Separate Performance Dimensions */}
          <div className="md:border-l md:border-[#D7E2EA]/16 md:pl-4">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 mb-2.5">
              03. Concentratie &amp; performance
            </h3>

            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2 py-0.5 border-b border-[#D7E2EA]/10">
                <dt className="font-mono text-[#646973] shrink-0">Concentratie</dt>
                <dd className="text-right text-[#D7E2EA] font-mono">{bottle.concentration}</dd>
              </div>
              <div className="flex justify-between gap-2 py-0.5 border-b border-[#D7E2EA]/10">
                <dt className="font-mono text-[#646973] shrink-0">Intensiteit</dt>
                <dd className="text-right text-[#D7E2EA]/90">{perf.intensity}</dd>
              </div>
              <div className="flex justify-between gap-2 py-0.5 border-b border-[#D7E2EA]/10">
                <dt className="font-mono text-[#646973] shrink-0">Projectie</dt>
                <dd className="text-right text-[#D7E2EA]/90">{perf.projection}</dd>
              </div>
              <div className="flex justify-between gap-2 py-0.5 border-b border-[#D7E2EA]/10">
                <dt className="font-mono text-[#646973] shrink-0">Sillage</dt>
                <dd className="text-right text-[#D7E2EA]/90">{perf.sillage}</dd>
              </div>
              <div className="flex justify-between gap-2 py-0.5 border-b border-[#D7E2EA]/10">
                <dt className="font-mono text-[#646973] shrink-0">Levensduur</dt>
                <dd className="text-right text-[#D7E2EA]/90">{perf.longevity}</dd>
              </div>
              <div className="pt-1">
                <dt className="font-mono text-[#646973] mb-0.5">Huidontwikkeling</dt>
                <dd className="text-[#BBCCD7]/85 leading-relaxed">{perf.skinDevelopment}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 2. Layering Matrix: 4 Niveaus */}
      <section className="studio-panel rounded-3xl p-5 flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
              Concentratie- &amp; Notenlogica
            </div>
            <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA]">
              Layering Matrix (4 Niveaus)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasExcelPairings && (
              <div className="flex items-center p-0.5 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20">
                <button
                  type="button"
                  onClick={() => setPreferAlgorithmic(false)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap ${
                    !preferAlgorithmic
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
                  }`}
                >
                  Excel Matrix
                </button>
                <button
                  type="button"
                  onClick={() => setPreferAlgorithmic(true)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap ${
                    preferAlgorithmic
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
                  }`}
                >
                  SCENTLAB Engine
                </button>
              </div>
            )}

            <label className="flex items-center gap-1.5 text-[11px] text-[#BBCCD7] cursor-pointer select-none px-3 py-1 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20">
              <input
                type="checkbox"
                checked={onlyOwnedPartners}
                onChange={(e) => {
                  setOnlyOwnedPartners(e.target.checked);
                  if (e.target.checked && hasExcelPairings) setPreferAlgorithmic(true);
                }}
                className="accent-[#BBCCD7]"
              />
              <span>Eigen collectie</span>
            </label>

            {activePairing && (
              <button
                type="button"
                onClick={() => onSelectPairing(null)}
                className="px-3 py-1 rounded-full text-[11px] font-mono bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 text-[#D7E2EA] border border-[#D7E2EA]/30 transition whitespace-nowrap"
              >
                Enkele fles
              </button>
            )}

            <button
              type="button"
              onClick={runHarmonyReview}
              disabled={harmonyLoading || tiers.length === 0}
              className="studio-cta-pill px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider disabled:opacity-60 transition flex items-center gap-1.5 whitespace-nowrap"
            >
              {harmonyLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Review genereren...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Scent Harmony Review</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
          {tiers.map((t) => {
            const isActive =
              activePairing?.tier === t.tier && activePairing?.partner.id === t.partner.id;
            return (
              <button
                key={`${t.tier}-${t.partner.id}`}
                type="button"
                onClick={() => onSelectPairing(isActive ? null : t)}
                className={`w-full text-left rounded-2xl p-3.5 border transition ${
                  isActive
                    ? 'bg-white border-white text-[#0C0C0C] shadow-lg'
                    : `${tierBorderAccents[t.color]} text-[#D7E2EA]`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-mono font-bold tracking-wide ${
                      isActive ? tierActiveTextColors[t.color] : tierTextColors[t.color]
                    }`}
                  >
                    {t.tier} · {t.subtitle}
                  </span>
                  <span
                    className={`text-[10px] font-mono ${
                      isActive ? 'text-[#0C0C0C]/65' : 'text-[#646973]'
                    }`}
                  >
                    {t.recommendationSource === 'excel_matrix'
                      ? 'Excel-aanbeveling'
                      : 'SCENTLAB-berekening'}
                  </span>
                </div>

                <div className="text-xs font-bold mt-1">
                  {bottle.name}{' '}
                  <span className={isActive ? 'text-[#0C0C0C]/60' : 'text-[#BBCCD7]'}>+</span>{' '}
                  {t.partner.house} {t.partner.name}{' '}
                  <span
                    className={`text-[10px] font-mono font-normal ${
                      isActive ? 'text-[#0C0C0C]/70' : 'text-[#BBCCD7]/75'
                    }`}
                  >
                    ({t.partner.concentration} · {t.partner.segment})
                  </span>
                </div>

                <p
                  className={`text-[11px] mt-1 leading-snug ${
                    isActive ? 'text-[#0C0C0C]/80' : 'text-[#BBCCD7]/80'
                  }`}
                >
                  {t.sourceText ? (
                    <>
                      <span
                        className={`font-mono ${
                          isActive ? 'text-[#0C0C0C]/65' : 'text-[#646973]'
                        }`}
                      >
                        Matrix:{' '}
                      </span>
                      {t.sourceText} — {t.reason}
                    </>
                  ) : (
                    t.reason
                  )}
                </p>
              </button>
            );
          })}
        </div>

        {harmonyError && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-xs text-rose-200">
            {harmonyError}
          </div>
        )}

        {harmonyReview && (
          <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/28 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D7E2EA]/16">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#BBCCD7] shrink-0" />
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/80">
                    Scent Harmony Review (AI-kwalitatieve analyse)
                  </div>
                  <h3 className="text-sm font-bold text-[#D7E2EA]">
                    {harmonyReview.overallHarmonyTitle}
                  </h3>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#BBCCD7]">
                Model: {harmonyReview.model}
              </span>
            </div>

            <p className="text-xs text-[#D7E2EA]/90 leading-relaxed">
              {harmonyReview.kwalitatieveReview}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-2xl bg-[#141414] border border-[#D7E2EA]/16 p-3">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#D7E2EA] mb-1">
                  <Scale className="w-3.5 h-3.5 text-[#BBCCD7]" />
                  <span>Advies over balans</span>
                </div>
                <p className="text-[#BBCCD7]/85 leading-relaxed">{harmonyReview.balansAdvies}</p>
              </div>

              <div className="rounded-2xl bg-[#141414] border border-sky-400/25 p-3">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-sky-300 mb-1">
                  <Waves className="w-3.5 h-3.5" />
                  <span>Advies over projectie &amp; sillage</span>
                </div>
                <p className="text-[#BBCCD7]/85 leading-relaxed">
                  {harmonyReview.projectieEnSillageAdvies}
                </p>
              </div>
            </div>

            {harmonyReview.combinatieReviews?.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#646973]">
                  Kwalitatieve duiding per combinatie
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {harmonyReview.combinatieReviews.map((item) => (
                    <div
                      key={`${item.tier}-${item.partnerSummary}`}
                      className="rounded-xl bg-[#141414] border border-[#D7E2EA]/16 p-3 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono font-bold text-[#BBCCD7]">{item.tier}</span>
                        <span className="font-mono text-[10px] text-[#646973]">
                          {item.balansPunt}
                        </span>
                      </div>
                      <div className="font-semibold text-[#D7E2EA] mb-0.5">
                        {item.partnerSummary}
                      </div>
                      <p className="text-[#BBCCD7]/80 leading-snug">{item.harmonyVerdict}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#646973] leading-snug">
              {harmonyReview.bronverantwoording}
            </p>
          </div>
        )}

        {!activePairing && (
          <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-3.5 text-xs text-[#BBCCD7]/85 leading-relaxed">
            <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D7E2EA] font-semibold mb-1">
              Concentratieregel
            </div>
            <div>
              Hogere concentratie (<span className="font-mono text-[#D7E2EA]">Extrait / Elixir / EDP</span>) zet de stevige basis neer; lichtere lagen (<span className="font-mono text-[#D7E2EA]">EDT / frisse EDP</span>) geven opening en projectie erbovenop. Tik op een niveau hierboven om de combinatie in 3D te laden.
            </div>
          </div>
        )}
      </section>

      {/* Interactive 3D Mannequin & Pulse Point Spray Calculator */}
      <SprayProtocolHUD bottle={bottle} partner={activePairing?.partner ?? null} />

      {/* 3. Active Combination Analysis, Spray Protocol & AI Analysis */}
      {activePairing && combination && (
        <section className="studio-panel rounded-3xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#D7E2EA]/16">
            <div>
              <div className="text-[11px] font-mono text-[#BBCCD7]">
                Actieve combinatie · {activePairing.tier} (
                {activePairing.recommendationSource === 'excel_matrix'
                  ? 'Bron: Excel Master Matrix'
                  : 'Bron: SCENTLAB Engine'}
                )
              </div>
              <h3 className="text-base font-bold text-[#D7E2EA] mt-0.5">
                {bottle.house} {bottle.name}{' '}
                <span className="text-[#BBCCD7]">×</span> {activePairing.partner.house}{' '}
                {activePairing.partner.name}
              </h3>
              <p className="text-xs text-[#646973] mt-1">
                Concentratie-interactie:{' '}
                <span className="text-[#BBCCD7] font-mono">{combination.concentrationRelation}</span>{' '}
                · Intensiteit: <span className="text-[#D7E2EA]">{combination.intensityLabel}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!activePairing.partner.isPartnerOnly && (
                <button
                  type="button"
                  onClick={() => onSelectBottle(activePairing.partner.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-mono bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/30 text-[#D7E2EA] transition flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Inspecteer partner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={runAiAnalysis}
                disabled={aiLoading}
                className="studio-cta-pill px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider disabled:opacity-60 transition flex items-center gap-1.5 whitespace-nowrap"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyseren...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI-analyse uitvoeren</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {combination.missingDataNotice && (
            <div className="flex items-start gap-2.5 text-xs text-[#D7E2EA] bg-[#0C0C0C] border border-[#D7E2EA]/25 rounded-2xl p-3">
              <AlertCircle className="w-4 h-4 text-[#BBCCD7] shrink-0 mt-0.5" />
              <span>{combination.missingDataNotice}</span>
            </div>
          )}

          {/* Data-driven Spray Protocol */}
          <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-4">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7] font-semibold mb-2.5">
              Laagvolgorde &amp; Praktisch Sprayprotocol ({activePairing.tier})
            </h4>

            <ol className="space-y-2 text-xs">
              <li>
                <span className="font-mono text-[#D7E2EA]">1. Basis (eerst aanbrengen): </span>
                <strong className="text-white">
                  {combination.protocol.first.house} {combination.protocol.first.name}
                </strong>{' '}
                — {combination.protocol.spraysFirst} ·{' '}
                <span className="text-[#BBCCD7]/80">{combination.protocol.placementFirst}</span>
              </li>
              <li>
                <span className="font-mono text-[#646973]">Wachttijd: </span>
                <span className="text-[#D7E2EA]/90">{combination.protocol.waitTime}</span>
              </li>
              <li>
                <span className="font-mono text-sky-300">2. Toplaag (daarna aanbrengen): </span>
                <strong className="text-white">
                  {combination.protocol.second.house} {combination.protocol.second.name}
                </strong>{' '}
                — {combination.protocol.spraysSecond} ·{' '}
                <span className="text-[#BBCCD7]/80">{combination.protocol.placementSecond}</span>
              </li>
              <li>
                <span className="font-mono text-[#646973]">Verwachte ontwikkeling: </span>
                <span className="text-[#D7E2EA]/90">{combination.protocol.expectedDevelopment}</span>
              </li>
            </ol>

            {combination.matchedGuideRule && (
              <div className="mt-3 pt-3 border-t border-[#D7E2EA]/15 text-xs">
                <div className="font-mono text-[11px] text-[#D7E2EA]">
                  Excel Gidsregel: {combination.matchedGuideRule.type} ({combination.matchedGuideRule.spray})
                </div>
                <p className="text-[#BBCCD7]/75 mt-0.5">{combination.matchedGuideRule.effect}</p>
              </div>
            )}

            <p className="mt-2.5 text-[11px] text-[#646973]">
              {combination.protocol.isExperimentalDisclaimer}
            </p>
          </div>

          {/* Combination Notes & Balance Breakdown */}
          <div>
            <h4 className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 mb-2">
              Noten- &amp; profielanalyse (brongegevens)
            </h4>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#0C0C0C] rounded-2xl p-3.5 border border-[#D7E2EA]/16">
              <div>
                <dt className="font-mono text-[#646973]">Overeenkomstige geurnoten</dt>
                <dd className="text-[#D7E2EA] mt-0.5">
                  {bottle.notes.length && activePairing.partner.notes.length
                    ? combination.sharedNotes.length > 0
                      ? combination.sharedNotes.join(', ')
                      : 'Geen directe overlap (contrastcombinatie)'
                    : 'Onbekend (noten ontbreken bij minstens één fles)'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[#646973]">Complementaire geurnoten</dt>
                <dd className="text-[#D7E2EA] mt-0.5">
                  {combination.complementaryNotes.length > 0
                    ? combination.complementaryNotes.join(', ')
                    : 'Onbekend'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[#646973]">Geurfamilies</dt>
                <dd className="text-[#D7E2EA] mt-0.5">
                  {combination.families.length > 0 ? combination.families.join(' · ') : 'Onbekend'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[#646973]">Verwachte balans</dt>
                <dd className="text-[#BBCCD7]/90 mt-0.5">{combination.expectedBalance}</dd>
              </div>
            </dl>
          </div>

          {/* AI Analysis Error */}
          {aiError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          {/* AI Analysis 9-Chapter Output */}
          {aiAnalysis && (
            <div className="pt-4 border-t border-[#D7E2EA]/16">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#BBCCD7]" />
                  <h4 className="text-sm font-bold text-[#D7E2EA]">
                    AI-layeringanalyse (voorspelling)
                  </h4>
                </div>
                <span className="text-[11px] font-mono text-[#BBCCD7]">
                  AI-voorspelling · Model: {aiAnalysis.model}
                </span>
              </div>

              <p className="text-xs text-[#646973] mb-3">{aiAnalysis.bronverantwoording}</p>

              <div className="grid grid-cols-1 gap-2.5 text-xs">
                {[
                  { title: '1. Combinatieoverzicht', body: aiAnalysis.combinatieoverzicht },
                  { title: '2. Geurprofielen', body: aiAnalysis.geurprofielen },
                  { title: '3. Overeenkomsten', body: aiAnalysis.overeenkomsten },
                  { title: '4. Complementaire eigenschappen', body: aiAnalysis.complementaireEigenschappen },
                  { title: '5. Mogelijke conflicten', body: aiAnalysis.mogelijkeConflicten },
                  { title: '6. Concentratieanalyse', body: aiAnalysis.concentratieanalyse },
                  { title: '7. Verwachte performance', body: aiAnalysis.verwachtePerformance },
                  { title: '8. Sprayprotocol', body: aiAnalysis.sprayprotocol },
                  { title: '9. Eindbeoordeling', body: aiAnalysis.eindbeoordeling },
                ].map((sec) => (
                  <div key={sec.title} className="py-2 border-t border-[#D7E2EA]/12">
                    <div className="font-mono text-[#BBCCD7] font-semibold mb-1">{sec.title}</div>
                    <p className="text-[#D7E2EA]/90 leading-relaxed">{sec.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
