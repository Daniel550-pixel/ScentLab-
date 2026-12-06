import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  ArrowRight,
  Check,
  Layers,
  Eye,
} from 'lucide-react';
import { getRecommendationDataCompleteness, toIndicativeMatchScore } from '../utils/recommendationScoring';
import { Fragrance, LayeringTierResult, OlfactoryRadarAxis } from '../types/fragrance';
import {
  analyzeCombination,
  computeFourTiers,
  computeOlfactoryRadarProfile,
} from '../utils/layeringEngine';

type QuizProfileId =
  | 'fresh'
  | 'woody'
  | 'oriental'
  | 'floral'
  | 'spicy'
  | 'smoky';

type QuizOccasionId = 'office' | 'daily' | 'evening';
type QuizSeasonId = 'warm_seasons' | 'cool_seasons' | 'allround';
type QuizIntensityId = 'light' | 'balanced' | 'bold';

interface ScentDiscoveryQuizProps {
  bottles: Fragrance[];
  partnerLookup: Record<string, Fragrance>;
  onApplyRecommendation: (baseId: string, pairing: LayeringTierResult) => void;
  onInspectBottleIn3D: (baseId: string) => void;
}

const PROFILE_OPTIONS: Array<{
  id: QuizProfileId;
  label: string;
  subtitle: string;
  axisKey: OlfactoryRadarAxis['key'];
  tempMatches: Fragrance['temp'][];
}> = [
  {
    id: 'fresh',
    label: 'Fris & Citrus',
    subtitle: 'Bergamot, citroen, ananas, munt en mariene helderheid',
    axisKey: 'citrus',
    tempMatches: ['Fris'],
  },
  {
    id: 'woody',
    label: 'Houtachtig & Aards',
    subtitle: 'Cederhout, sandelhout, vetiver, berk en eikenmos',
    axisKey: 'woody',
    tempMatches: ['Gebalanceerd', 'Fris'],
  },
  {
    id: 'oriental',
    label: 'Oriëntaals & Warm',
    subtitle: 'Amber, vanille, tonkaboon, honing en rijke gourmand-warmte',
    axisKey: 'sweet',
    tempMatches: ['Warm'],
  },
  {
    id: 'floral',
    label: 'Bloemig & Poederig',
    subtitle: 'Iris, roos, oranjebloesem, lavendel en zachte muskus',
    axisKey: 'floral',
    tempMatches: ['Gebalanceerd'],
  },
  {
    id: 'spicy',
    label: 'Kruidig & Aromatisch',
    subtitle: 'Kardemom, zwarte peper, gember, kaneel en saffraan',
    axisKey: 'spicy',
    tempMatches: ['Warm', 'Gebalanceerd'],
  },
  {
    id: 'smoky',
    label: 'Donker, Oud & Leer',
    subtitle: 'Oud, leer, tabak, wierook en krachtige harsen',
    axisKey: 'smoky',
    tempMatches: ['Donker'],
  },
];

const OCCASION_OPTIONS: Array<{
  id: QuizOccasionId;
  label: string;
  description: string;
}> = [
  {
    id: 'office',
    label: 'Kantoor & Overdag',
    description: 'Verzorgd, professioneel en beheerste projectie op korte afstand',
  },
  {
    id: 'daily',
    label: 'Dagelijks & Signatuur',
    description: 'Veelzijdige combinatie met herkenbaar karakter van ochtend tot avond',
  },
  {
    id: 'evening',
    label: 'Avond, Dates & Statement',
    description: 'Diep, gelaagd geurspoor met maximale complexiteit en aantrekkingskracht',
  },
];

const SEASON_OPTIONS: Array<{ id: QuizSeasonId; label: string; hint: string }> = [
  { id: 'warm_seasons', label: 'Lente / Zomer', hint: 'Luchtige opening en heldere sillage' },
  { id: 'cool_seasons', label: 'Herfst / Winter', hint: 'Warme diepte en lange draagkracht' },
  { id: 'allround', label: 'Alle seizoenen', hint: 'Gebalanceerd inzetbaar het hele jaar door' },
];

const INTENSITY_OPTIONS: Array<{ id: QuizIntensityId; label: string; range: string }> = [
  { id: 'light', label: 'Luchtig & Subtiel', range: 'Zwaarte 1–5 · EDT / frisse EDP' },
  { id: 'balanced', label: 'Gebalanceerd', range: 'Zwaarte 5–7 · EDP / Parfum' },
  { id: 'bold', label: 'Krachtig & Diep', range: 'Zwaarte 7–10 · Extrait / Elixir' },
];

interface CuratedRecommendation {
  base: Fragrance;
  tierResult: LayeringTierResult;
  matchPercent: number;
  dataCompletenessPercent: number;
  matchReasons: string[];
  sharedNotes: string[];
  concentrationRelation: string;
  expectedBalance: string;
}

export const ScentDiscoveryQuiz: React.FC<ScentDiscoveryQuizProps> = ({
  bottles,
  partnerLookup,
  onApplyRecommendation,
  onInspectBottleIn3D,
}) => {
  const [selectedProfiles, setSelectedProfiles] = useState<QuizProfileId[]>([
    'fresh',
    'woody',
  ]);
  const [occasion, setOccasion] = useState<QuizOccasionId>('daily');
  const [season, setSeason] = useState<QuizSeasonId>('allround');
  const [intensity, setIntensity] = useState<QuizIntensityId>('balanced');
  const [onlyOwnedBase, setOnlyOwnedBase] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(true);

  const toggleProfile = (id: QuizProfileId) => {
    setSelectedProfiles((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const resetQuiz = () => {
    setSelectedProfiles(['fresh', 'woody']);
    setOccasion('daily');
    setSeason('allround');
    setIntensity('balanced');
    setOnlyOwnedBase(false);
    setHasSubmitted(false);
  };

  const ownedCount = useMemo(
    () => bottles.filter((b) => !b.isPartnerOnly && b.owned).length,
    [bottles]
  );

  const recommendations: CuratedRecommendation[] = useMemo(() => {
    if (!hasSubmitted || selectedProfiles.length === 0) return [];

    const catalogBases = bottles.filter((b) => !b.isPartnerOnly);
    const activeBases =
      onlyOwnedBase && ownedCount > 0
        ? catalogBases.filter((b) => b.owned)
        : catalogBases;

    const chosenDefs = PROFILE_OPTIONS.filter((p) => selectedProfiles.includes(p.id));
    const scoredCandidates: Array<{
      rec: CuratedRecommendation;
      rawScore: number;
    }> = [];

    for (const base of activeBases) {
      const tiers = computeFourTiers(base, bottles, partnerLookup, false);
      const baseRadar = computeOlfactoryRadarProfile(base);

      for (const tierResult of tiers) {
        const partner = tierResult.partner;
        const partnerRadar = computeOlfactoryRadarProfile(partner);
        const combo = analyzeCombination(base, partner);

        let score = 0;
        const reasons: string[] = [];

        let profileHits = 0;
        chosenDefs.forEach((def) => {
          const baseAxisScore =
            baseRadar.known
              ? baseRadar.axes.find((a) => a.key === def.axisKey)?.score ?? 0
              : 0;
          const partnerAxisScore =
            partnerRadar.known
              ? partnerRadar.axes.find((a) => a.key === def.axisKey)?.score ?? 0
              : 0;

          const combinedAxis = baseAxisScore * 0.65 + partnerAxisScore * 0.55;
          if (combinedAxis > 0) {
            score += combinedAxis * 4.2;
            if (combinedAxis >= 3) profileHits += 1;
          } else if (def.tempMatches.includes(base.temp)) {
            score += 7.5;
            profileHits += 1;
          }
        });

        if (profileHits > 0) {
          reasons.push(
            `Sluit aan op ${chosenDefs
              .slice(0, 2)
              .map((d) => d.label)
              .join(' & ')}`
          );
        }

        if (tierResult.tier === 'BEST') {
          score += 14;
          reasons.push('Top-tier BEST combinatie');
        } else if (tierResult.tier === 'BETER') {
          score += 10;
        } else if (tierResult.tier === 'GLOEDNIEUW') {
          score += occasion === 'evening' ? 11 : 6;
        } else {
          score += occasion === 'office' ? 10 : 5;
        }

        if (tierResult.recommendationSource === 'excel_matrix') {
          score += 6;
          reasons.push('Gevalideerd in Excel Master Matrix');
        }

        const avgHeaviness =
          base.heaviness !== null && partner.heaviness !== null
            ? (base.heaviness + partner.heaviness) / 2
            : base.heaviness ?? partner.heaviness ?? 5.5;

        if (intensity === 'light') {
          score += avgHeaviness <= 5.5 ? 14 : avgHeaviness <= 6.8 ? 4 : -10;
        } else if (intensity === 'balanced') {
          score += avgHeaviness >= 4.5 && avgHeaviness <= 7.5 ? 14 : 4;
        } else {
          score += avgHeaviness >= 7.2 ? 15 : avgHeaviness >= 6 ? 6 : -6;
        }

        if (occasion === 'office') {
          score += avgHeaviness <= 6.2 ? 12 : -8;
          if (base.temp === 'Fris' || base.temp === 'Gebalanceerd') score += 6;
        } else if (occasion === 'daily') {
          score += avgHeaviness >= 4.5 && avgHeaviness <= 7.5 ? 10 : 3;
        } else {
          score += avgHeaviness >= 6.8 ? 13 : 2;
          if (base.temp === 'Warm' || base.temp === 'Donker') score += 6;
        }

        const seasonStr = `${base.season ?? ''} ${base.matrixSeason ?? ''}`.toLowerCase();
        if (season === 'warm_seasons') {
          if (seasonStr.includes('lente') || seasonStr.includes('zomer')) {
            score += 12;
            reasons.push('Ideaal voor lente & zomer');
          } else if (seasonStr.includes('diepe winter')) {
            score -= 10;
          }
        } else if (season === 'cool_seasons') {
          if (seasonStr.includes('herfst') || seasonStr.includes('winter')) {
            score += 12;
            reasons.push('Sterk in herfst & winter');
          } else if (seasonStr.includes('zomer') && !seasonStr.includes('herfst')) {
            score -= 6;
          }
        } else {
          if (seasonStr.includes('allround') || seasonStr.includes('alle seizoenen')) {
            score += 12;
            reasons.push('Het hele jaar draagbaar');
          } else {
            score += 4;
          }
        }

        if (combo.sharedNotes.length > 0) {
          score += Math.min(8, combo.sharedNotes.length * 3.5);
        }

        const matchPercent = toIndicativeMatchScore(score);
        const dataCompletenessPercent = getRecommendationDataCompleteness(base, partner);

        scoredCandidates.push({
          rawScore: score,
          rec: {
            base,
            tierResult,
            matchPercent,
            dataCompletenessPercent,
            matchReasons: reasons.slice(0, 3),
            sharedNotes: combo.sharedNotes,
            concentrationRelation: combo.concentrationRelation,
            expectedBalance: combo.expectedBalance,
          },
        });
      }
    }

    scoredCandidates.sort((a, b) => b.rawScore - a.rawScore);

    const picked: CuratedRecommendation[] = [];
    const seenBases = new Set<string>();
    const seenPartners = new Set<string>();

    for (const item of scoredCandidates) {
      if (seenBases.has(item.rec.base.id)) continue;
      if (seenPartners.has(item.rec.tierResult.partner.id) && picked.length < 2) continue;
      seenBases.add(item.rec.base.id);
      seenPartners.add(item.rec.tierResult.partner.id);
      picked.push(item.rec);
      if (picked.length >= 3) break;
    }

    return picked;
  }, [
    hasSubmitted,
    selectedProfiles,
    occasion,
    season,
    intensity,
    onlyOwnedBase,
    ownedCount,
    bottles,
    partnerLookup,
  ]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-6">
      {/* Editorial Header */}
      <section className="studio-panel rounded-3xl p-6 md:p-8 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75">
            Gecureerde Layering-Aanbeveling · Catalogus &amp; Excel Matrix
          </div>
          <h1 className="hero-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-none mt-2">
            Scent Discovery Quiz
          </h1>
          <p className="text-xs sm:text-sm text-[#BBCCD7]/85 mt-3 leading-relaxed">
            Kies jouw favoriete geurprofielen, gelegenheid en intensiteit. De indicatieve score is een interne rangschikkingsheuristiek, geen gemeten kans. Datavolledigheid toont of de gebruikte noten- en zwaartegegevens beschikbaar zijn. SCENTLAB rangschikt
            direct de best passende top-tier combinaties uit het huidige assortiment en de Excel
            Master Matrix.
          </p>
        </div>

        <button
          type="button"
          onClick={resetQuiz}
          className="px-4 py-2 rounded-full text-xs font-mono bg-[#0C0C0C] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] text-[#D7E2EA] border border-[#D7E2EA]/30 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Voorkeuren resetten</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Quiz Controls */}
        <section className="lg:col-span-5 studio-panel rounded-3xl p-5 flex flex-col gap-5">
          {/* Step 01: Preferred Scent Profiles */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-xl font-black text-[#BBCCD7]/55 tabular-nums">01</span>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#D7E2EA]">
                  Gewenste geurfamilies
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#BBCCD7]/75 tabular-nums">
                {selectedProfiles.length}/3 gekozen
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {PROFILE_OPTIONS.map((opt) => {
                const active = selectedProfiles.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      toggleProfile(opt.id);
                      setHasSubmitted(true);
                    }}
                    className={`text-left rounded-2xl p-3.5 border transition flex items-start justify-between gap-3 ${
                      active
                        ? 'bg-white border-white text-[#0C0C0C] shadow-md'
                        : 'bg-[#0C0C0C] border-[#D7E2EA]/16 text-[#D7E2EA] hover:border-[#D7E2EA]/45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wide">{opt.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 leading-snug ${
                          active ? 'text-[#0C0C0C]/75' : 'text-[#BBCCD7]/75'
                        }`}
                      >
                        {opt.subtitle}
                      </div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        active
                          ? 'bg-[#0C0C0C] border-[#0C0C0C] text-white'
                          : 'border-[#D7E2EA]/25 bg-[#141414] text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 02: Occasion */}
          <div className="pt-4 border-t border-[#D7E2EA]/16">
            <div className="flex items-baseline gap-2.5 mb-3">
              <span className="text-xl font-black text-[#BBCCD7]/55 tabular-nums">02</span>
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#D7E2EA]">
                Gelegenheid &amp; moment
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {OCCASION_OPTIONS.map((opt) => {
                const active = occasion === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setOccasion(opt.id);
                      setHasSubmitted(true);
                    }}
                    className={`text-left rounded-2xl px-4 py-3 border transition ${
                      active
                        ? 'bg-white border-white text-[#0C0C0C] shadow-md'
                        : 'bg-[#0C0C0C] border-[#D7E2EA]/16 text-[#D7E2EA] hover:border-[#D7E2EA]/45'
                    }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-wide">{opt.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-[#0C0C0C]/75' : 'text-[#BBCCD7]/75'
                      }`}
                    >
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 03: Season & Intensity */}
          <div className="pt-4 border-t border-[#D7E2EA]/16 flex flex-col gap-4">
            <div>
              <div className="flex items-baseline gap-2.5 mb-2.5">
                <span className="text-xl font-black text-[#BBCCD7]/55 tabular-nums">03</span>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#D7E2EA]">
                  Seizoen &amp; draagkracht
                </h2>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SEASON_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSeason(opt.id);
                      setHasSubmitted(true);
                    }}
                    className={`rounded-full px-2.5 py-2 text-center border transition ${
                      season === opt.id
                        ? 'bg-white border-white text-[#0C0C0C] font-bold'
                        : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#BBCCD7] hover:text-[#D7E2EA]'
                    }`}
                  >
                    <div className="text-[11px]">{opt.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {INTENSITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setIntensity(opt.id);
                    setHasSubmitted(true);
                  }}
                  className={`rounded-2xl px-3 py-2.5 text-left border transition ${
                    intensity === opt.id
                      ? 'bg-white border-white text-[#0C0C0C] shadow-md'
                      : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA] hover:border-[#D7E2EA]/45'
                  }`}
                >
                  <div className="text-[11px] font-bold">{opt.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 leading-tight ${
                      intensity === opt.id ? 'text-[#0C0C0C]/70' : 'text-[#646973]'
                    }`}
                  >
                    {opt.range}
                  </div>
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-[#BBCCD7] cursor-pointer select-none px-4 py-2.5 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/18">
              <span>Alleen basisfles uit eigen collectie ({ownedCount} gemarkeerd)</span>
              <input
                type="checkbox"
                checked={onlyOwnedBase}
                onChange={(e) => {
                  setOnlyOwnedBase(e.target.checked);
                  setHasSubmitted(true);
                }}
                className="accent-[#BBCCD7]"
              />
            </label>
          </div>
        </section>

        {/* Right Column: Curated Recommendations */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="studio-panel rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D7E2EA]/16">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
                  Persoonlijke Selectie uit {bottles.filter((b) => !b.isPartnerOnly).length} Flessen
                </div>
                <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] flex items-center gap-2 mt-0.5">
                  <Sparkles className="w-4 h-4 text-[#BBCCD7] shrink-0" />
                  <span>Gecureerde Top-Tier Combinaties</span>
                </h2>
              </div>

              {onlyOwnedBase && ownedCount === 0 && (
                <span className="text-[11px] font-mono text-[#BBCCD7]">
                  Geen eigen flessen gemarkeerd — volledige catalogus getoond
                </span>
              )}
            </div>

            {!hasSubmitted || recommendations.length === 0 ? (
              <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-6 text-center flex flex-col items-center gap-3">
                <p className="text-xs text-[#BBCCD7]/80 max-w-md leading-relaxed">
                  Kies links je gewenste geurprofielen om gecureerde top-tier combinaties uit de
                  SCENTLAB-catalogus te berekenen.
                </p>
                <button
                  type="button"
                  onClick={() => setHasSubmitted(true)}
                  className="studio-cta-pill px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition"
                >
                  Toon aanbevelingen
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {recommendations.map((rec, index) => (
                  <article
                    key={`${rec.base.id}-${rec.tierResult.partner.id}`}
                    className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/20 p-4 sm:p-5 flex flex-col gap-3 hover:border-[#D7E2EA]/45 transition"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-[#BBCCD7]">
                          <span className="text-[#D7E2EA] font-bold">
                            0{index + 1} Aanbevolen
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {rec.tierResult.tier} ({rec.tierResult.subtitle})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300 font-semibold tabular-nums">
                            {rec.matchPercent}% Indicatieve match · {rec.dataCompletenessPercent}% datavolledigheid
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-[#D7E2EA] mt-1">
                          {rec.base.house} {rec.base.name}{' '}
                          <span className="text-[#BBCCD7]">×</span>{' '}
                          {rec.tierResult.partner.house} {rec.tierResult.partner.name}
                        </h3>

                        <div className="text-[11px] font-mono text-[#646973] mt-0.5">
                          {rec.base.concentration} ({rec.base.segment}) +{' '}
                          {rec.tierResult.partner.concentration} ({rec.tierResult.partner.segment})
                          {' · '}
                          {rec.tierResult.recommendationSource === 'excel_matrix'
                            ? 'Bron: Excel Master Matrix'
                            : 'Bron: SCENTLAB Engine'}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onInspectBottleIn3D(rec.base.id)}
                          className="px-3.5 py-1.5 rounded-full text-[11px] font-mono bg-[#141414] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] text-[#D7E2EA] border border-[#D7E2EA]/28 transition flex items-center gap-1 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Enkele fles</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onApplyRecommendation(rec.base.id, rec.tierResult)}
                          className="studio-cta-pill px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Open in 3D Laboratorium</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#D7E2EA]/85 leading-relaxed">
                      {rec.tierResult.sourceText
                        ? `${rec.tierResult.sourceText} — ${rec.tierResult.reason}`
                        : rec.tierResult.reason}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2.5 border-t border-[#D7E2EA]/14 text-[11px]">
                      <div>
                        <span className="font-mono text-[#646973]">Match-argumenten: </span>
                        <span className="text-[#BBCCD7]">
                          {rec.matchReasons.length > 0
                            ? rec.matchReasons.join(' · ')
                            : rec.expectedBalance}
                        </span>
                      </div>
                      <div>
                        <span className="font-mono text-[#646973]">Noten &amp; stapeling: </span>
                        <span className="text-[#BBCCD7]">
                          {rec.sharedNotes.length > 0
                            ? `Gedeeld: ${rec.sharedNotes.join(', ')}`
                            : 'Complementaire contrastcombinatie'}{' '}
                          ({rec.concentrationRelation})
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
