import { Fragrance } from '../types/fragrance';

export type SeasonKey = 'lente' | 'zomer' | 'herfst' | 'winter';
export type TempBandKey = 'hot' | 'warm' | 'mild' | 'cool' | 'cold';

export interface SeasonDefinition {
  key: SeasonKey;
  label: string;
}

export interface TempBandDefinition {
  key: TempBandKey;
  rangeLabel: string;
  descriptor: string;
  midpointC: number;
}

export const SEASONS: SeasonDefinition[] = [
  { key: 'lente', label: 'Lente' },
  { key: 'zomer', label: 'Zomer' },
  { key: 'herfst', label: 'Herfst' },
  { key: 'winter', label: 'Winter' },
];

export const TEMP_BANDS: TempBandDefinition[] = [
  { key: 'hot', rangeLabel: '> 25 °C', descriptor: 'Zomerhitte & zon', midpointC: 28 },
  { key: 'warm', rangeLabel: '18 – 25 °C', descriptor: 'Mild warm & terras', midpointC: 21.5 },
  { key: 'mild', rangeLabel: '10 – 18 °C', descriptor: 'Fris tussenseizoen', midpointC: 14 },
  { key: 'cool', rangeLabel: '2 – 10 °C', descriptor: 'Koud herfst/winter', midpointC: 6 },
  { key: 'cold', rangeLabel: '< 2 °C', descriptor: 'Vrieskou & diepe winter', midpointC: -2 },
];

// Natural seasonal plausibility multiplier between ambient temp band and season
const SEASON_TEMP_PLAUSIBILITY: Record<TempBandKey, Record<SeasonKey, number>> = {
  hot: { lente: 0.72, zomer: 1.0, herfst: 0.52, winter: 0.25 },
  warm: { lente: 1.0, zomer: 0.96, herfst: 0.78, winter: 0.42 },
  mild: { lente: 0.96, zomer: 0.74, herfst: 1.0, winter: 0.72 },
  cool: { lente: 0.68, zomer: 0.32, herfst: 0.98, winter: 1.0 },
  cold: { lente: 0.35, zomer: 0.15, herfst: 0.75, winter: 1.0 },
};

export interface SeasonalityProfile {
  known: boolean;
  seasonAffinity: Record<SeasonKey, number>;
  tempAffinity: Record<TempBandKey, number>;
  matrix: Record<TempBandKey, Record<SeasonKey, number>>;
  optimalTempRange: string;
  optimalMinC: number;
  optimalMaxC: number;
  peakSeasons: string;
  sourceSummary: string;
}

function clampScore(val: number): number {
  return Math.max(5, Math.min(100, Math.round(val)));
}

export function computeSeasonalityProfile(fragrance: Fragrance): SeasonalityProfile {
  const combinedSeasonStr = `${fragrance.season ?? ''} ${fragrance.matrixSeason ?? ''}`.toLowerCase().trim();
  const hasNotes = fragrance.notes && fragrance.notes.length > 0;
  const hasTemp = fragrance.temp !== 'Niet opgegeven';
  const hasHeaviness = fragrance.heaviness !== null;
  const hasSeasonText = combinedSeasonStr.length > 0;

  if (!hasSeasonText && !hasTemp && !hasHeaviness && !hasNotes) {
    return {
      known: false,
      seasonAffinity: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
      tempAffinity: { hot: 0, warm: 0, mild: 0, cool: 0, cold: 0 },
      matrix: {
        hot: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
        warm: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
        mild: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
        cool: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
        cold: { lente: 0, zomer: 0, herfst: 0, winter: 0 },
      },
      optimalTempRange: 'Onbekend',
      optimalMinC: 0,
      optimalMaxC: 0,
      peakSeasons: 'Onbekend',
      sourceSummary: 'Geen seizoens-, zwaarte- of temperatuurdata in bronbestand.',
    };
  }

  // 1. Season affinity from explicit season/matrixSeason + fallback from temp/heaviness
  const seasonAffinity: Record<SeasonKey, number> = {
    lente: 45,
    zomer: 45,
    herfst: 45,
    winter: 45,
  };

  if (hasSeasonText) {
    const isAllround =
      combinedSeasonStr.includes('allround') || combinedSeasonStr.includes('alle seizoenen');
    if (isAllround) {
      seasonAffinity.lente = 84;
      seasonAffinity.zomer = 76;
      seasonAffinity.herfst = 86;
      seasonAffinity.winter = 74;
    }
    if (combinedSeasonStr.includes('lente')) seasonAffinity.lente = Math.max(seasonAffinity.lente, 90);
    if (combinedSeasonStr.includes('zomer')) seasonAffinity.zomer = Math.max(seasonAffinity.zomer, 92);
    if (combinedSeasonStr.includes('herfst')) seasonAffinity.herfst = Math.max(seasonAffinity.herfst, 92);
    if (combinedSeasonStr.includes('winter')) seasonAffinity.winter = Math.max(seasonAffinity.winter, 94);
    if (combinedSeasonStr.includes('diepe winter')) {
      seasonAffinity.winter = 98;
      seasonAffinity.zomer = Math.min(seasonAffinity.zomer, 18);
    }
    if (combinedSeasonStr.includes('avond') || combinedSeasonStr.includes('dates')) {
      seasonAffinity.herfst = Math.max(seasonAffinity.herfst, 82);
      seasonAffinity.winter = Math.max(seasonAffinity.winter, 80);
    }
  } else {
    // Derive carefully from temp and heaviness
    const h = fragrance.heaviness ?? 5;
    if (fragrance.temp === 'Fris' || h <= 4) {
      seasonAffinity.lente = 88;
      seasonAffinity.zomer = 92;
      seasonAffinity.herfst = 56;
      seasonAffinity.winter = 32;
    } else if (fragrance.temp === 'Gebalanceerd' || (h >= 5 && h <= 6)) {
      seasonAffinity.lente = 86;
      seasonAffinity.zomer = 70;
      seasonAffinity.herfst = 86;
      seasonAffinity.winter = 66;
    } else if (fragrance.temp === 'Warm') {
      seasonAffinity.lente = 54;
      seasonAffinity.zomer = 24;
      seasonAffinity.herfst = 92;
      seasonAffinity.winter = 90;
    } else if (fragrance.temp === 'Donker' || h >= 8) {
      seasonAffinity.lente = 34;
      seasonAffinity.zomer = 15;
      seasonAffinity.herfst = 86;
      seasonAffinity.winter = 96;
    }
  }

  // Temper summer if very heavy / dark
  const effectiveHeaviness =
    fragrance.heaviness ??
    (fragrance.temp === 'Donker'
      ? 8.5
      : fragrance.temp === 'Warm'
      ? 7.5
      : fragrance.temp === 'Fris'
      ? 4.2
      : 5.5);

  if (effectiveHeaviness >= 8) {
    seasonAffinity.zomer = Math.min(seasonAffinity.zomer, 32);
    seasonAffinity.lente = Math.min(seasonAffinity.lente, 58);
    seasonAffinity.winter = Math.max(seasonAffinity.winter, 88);
  } else if (effectiveHeaviness <= 4) {
    seasonAffinity.zomer = Math.max(seasonAffinity.zomer, 84);
    seasonAffinity.winter = Math.min(seasonAffinity.winter, 46);
  }

  // 2. Ideal thermal center (°C) based on heaviness, temp character & concentration weight
  let idealCenterC = 14 - (effectiveHeaviness - 5.5) * 3.1;
  if (fragrance.temp === 'Fris') idealCenterC += 4.5;
  if (fragrance.temp === 'Warm') idealCenterC -= 3.2;
  if (fragrance.temp === 'Donker') idealCenterC -= 5.0;
  if (fragrance.concWeight >= 4) idealCenterC -= 2.0; // Extrait / Elixir performs better in cooler air
  if (fragrance.concWeight === 1) idealCenterC += 2.2; // EDT breathes better in warmer air

  idealCenterC = Math.max(-2, Math.min(27, idealCenterC));
  const spreadC = fragrance.temp === 'Gebalanceerd' ? 11.5 : 9.2;

  const optimalMinC = Math.max(-5, Math.round(idealCenterC - spreadC * 0.72));
  const optimalMaxC = Math.min(34, Math.round(idealCenterC + spreadC * 0.72));

  const tempAffinity: Record<TempBandKey, number> = {
    hot: 0,
    warm: 0,
    mild: 0,
    cool: 0,
    cold: 0,
  };

  for (const band of TEMP_BANDS) {
    const dist = Math.abs(band.midpointC - idealCenterC);
    const gaussian = Math.exp(-(dist * dist) / (2 * spreadC * spreadC));
    tempAffinity[band.key] = clampScore(12 + gaussian * 88);
  }

  // Build 5x4 matrix
  const matrix = {} as Record<TempBandKey, Record<SeasonKey, number>>;
  for (const band of TEMP_BANDS) {
    matrix[band.key] = {} as Record<SeasonKey, number>;
    for (const season of SEASONS) {
      const sScore = seasonAffinity[season.key];
      const tScore = tempAffinity[band.key];
      const plausibility = SEASON_TEMP_PLAUSIBILITY[band.key][season.key];
      const raw = (sScore * 0.45 + tScore * 0.55) * (0.45 + 0.55 * plausibility);
      matrix[band.key][season.key] = clampScore(raw);
    }
  }

  const topSeasons = SEASONS.filter((s) => seasonAffinity[s.key] >= 74).map((s) => s.label);
  const peakSeasons =
    topSeasons.length >= 4
      ? 'Hele jaar (Allround)'
      : topSeasons.length > 0
      ? topSeasons.join(' · ')
      : SEASONS.slice().sort((a, b) => seasonAffinity[b.key] - seasonAffinity[a.key])[0].label;

  const sourceParts: string[] = [];
  if (fragrance.season || fragrance.matrixSeason) sourceParts.push('seizoenslabel');
  if (hasTemp) sourceParts.push(`karakter (${fragrance.temp})`);
  if (hasHeaviness) sourceParts.push(`zwaarte (${fragrance.heaviness}/10)`);
  sourceParts.push(`concentratie (${fragrance.concentration})`);

  return {
    known: true,
    seasonAffinity,
    tempAffinity,
    matrix,
    optimalTempRange: `${optimalMinC} °C tot ${optimalMaxC} °C`,
    optimalMinC,
    optimalMaxC,
    peakSeasons,
    sourceSummary: `Berekend op basis van ${sourceParts.join(', ')}.`,
  };
}

export interface ComparisonHeatmapData {
  base: SeasonalityProfile;
  partner: SeasonalityProfile | null;
  blendMatrix: Record<TempBandKey, Record<SeasonKey, number>> | null;
  overlapTempRange: string | null;
  overlapMinC: number | null;
  overlapMaxC: number | null;
  comparisonNote: string;
}

export function buildComparisonHeatmap(
  bottle: Fragrance,
  partner: Fragrance | null
): ComparisonHeatmapData {
  const base = computeSeasonalityProfile(bottle);
  const partnerProfile = partner ? computeSeasonalityProfile(partner) : null;

  if (!partner || !partnerProfile || !partnerProfile.known || !base.known) {
    return {
      base,
      partner: partnerProfile,
      blendMatrix: null,
      overlapTempRange: null,
      overlapMinC: null,
      overlapMaxC: null,
      comparisonNote: partner
        ? 'Partner bevat onvoldoende klimaat- of seizoensgegevens in het bronbestand voor directe overlap.'
        : 'Selecteer een layering-partner in de Matrix om het optimale temperatuurbereik te vergelijken.',
    };
  }

  const blendMatrix = {} as Record<TempBandKey, Record<SeasonKey, number>>;
  for (const band of TEMP_BANDS) {
    blendMatrix[band.key] = {} as Record<SeasonKey, number>;
    for (const season of SEASONS) {
      const bVal = base.matrix[band.key][season.key];
      const pVal = partnerProfile.matrix[band.key][season.key];
      // Geometric-weighted blend rewards cells where both fragrances thrive together
      const harmonic = Math.sqrt(Math.max(1, bVal) * Math.max(1, pVal));
      const mean = (bVal + pVal) / 2;
      blendMatrix[band.key][season.key] = clampScore(harmonic * 0.6 + mean * 0.4);
    }
  }

  const overlapMin = Math.max(base.optimalMinC, partnerProfile.optimalMinC);
  const overlapMax = Math.min(base.optimalMaxC, partnerProfile.optimalMaxC);

  let overlapTempRange: string;
  let comparisonNote: string;

  if (overlapMin <= overlapMax && overlapMax - overlapMin >= 3) {
    overlapTempRange = `${overlapMin} °C tot ${overlapMax} °C`;
    comparisonNote = `Sterke thermische overlap tussen ${bottle.name} en ${partner.name}: beide blijven in balans tussen ${overlapMin} °C en ${overlapMax} °C.`;
  } else {
    const midLow = Math.round((base.optimalMinC + partnerProfile.optimalMinC) / 2);
    const midHigh = Math.round((base.optimalMaxC + partnerProfile.optimalMaxC) / 2);
    overlapTempRange = `${midLow} °C tot ${midHigh} °C (tussenbereik)`;
    comparisonNote = `Thermisch contrast: ${bottle.name} (${base.optimalTempRange}) en ${partner.name} (${partnerProfile.optimalTempRange}) vullen elkaar aan in het overgangsweer.`;
  }

  return {
    base,
    partner: partnerProfile,
    blendMatrix,
    overlapTempRange,
    overlapMinC: overlapMin <= overlapMax ? overlapMin : Math.round((base.optimalMinC + partnerProfile.optimalMinC) / 2),
    overlapMaxC: overlapMin <= overlapMax ? overlapMax : Math.round((base.optimalMaxC + partnerProfile.optimalMaxC) / 2),
    comparisonNote,
  };
}
