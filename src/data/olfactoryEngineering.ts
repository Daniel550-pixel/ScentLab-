import {
  DnaFamilyKey,
  Fragrance,
  OlfactoryVectors,
  SkinChemistryProfile,
  SprayZoneAllocation,
  SprayZoneId,
  SprayZoneRegion,
} from '../types/fragrance';
import { AmbientEnvironmentKey } from './middleEastLayeringSystem';

/* ============================================================================
 * 1. MACERATION & BATCH AGING ENGINE (4D Maturation Curves)
 * ========================================================================== */

export interface MacerationProfile {
  fragranceId: string;
  daysElapsed: number;
  weeksElapsed: number;
  isUserLogged: boolean;
  firstSprayDate: string | null;
  purchaseDate: string | null;
  daysOwned: number | null;
  phaseCode: string;
  phaseTitle: string;
  phaseSummary: string;
  oxidationPct: number;
  alcoholSharpnessPct: number;
  resinIntegrationPct: number;
  estimatedLongevityBonusHours: number;
  preMacerationLongevityHours: number;
  postMacerationLongevityHours: number;
  liquidRichnessFactor: number; // 0.0 (fresh spray) -> 1.0 (deep mature oil)
  curvePoints: Array<{ week: number; sharpness: number; integration: number }>;
}

export function computeDaysSinceDate(isoDate: string | null | undefined): number | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  const diffMs = Date.now() - parsed;
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function evaluateMacerationMaturity(
  fragrance: Fragrance,
  loggedDateIso?: string | null,
  simulatedWeeksOverride?: number | null,
  purchaseDateIso?: string | null
): MacerationProfile {
  const realDays = computeDaysSinceDate(loggedDateIso);
  const daysOwned = computeDaysSinceDate(purchaseDateIso);
  const isUserLogged = realDays !== null && simulatedWeeksOverride == null;
  const daysElapsed =
    simulatedWeeksOverride != null
      ? Math.max(0, Math.round(simulatedWeeksOverride * 7))
      : realDays ?? 0;
  const weeksElapsed = Number((daysElapsed / 7).toFixed(1));

  const isExtrait =
    fragrance.concentration.toLowerCase().includes('extrait') ||
    fragrance.concentration.toLowerCase().includes('elixir');
  const isWarmOrDark = fragrance.temp === 'Warm' || fragrance.temp === 'Donker';

  // Arabian high-concentration resinous EDPs/Extraits show steeper maceration transformation
  const maturationSpeed = isExtrait ? 0.055 : isWarmOrDark ? 0.068 : 0.085;
  const oxidationRaw = 1 - Math.exp(-maturationSpeed * daysElapsed);
  const oxidationPct = Math.round(Math.min(100, Math.max(4, oxidationRaw * 100)));

  const alcoholSharpnessPct = Math.round(
    Math.max(10, 84 - oxidationRaw * (isWarmOrDark ? 70 : 62))
  );
  const resinIntegrationPct = Math.round(
    Math.min(98, 24 + oxidationRaw * (isExtrait ? 74 : 68))
  );

  const baseHours =
    isExtrait ? 10.5 : fragrance.concWeight >= 2 ? 7.5 : 4.5;
  const maxBonus = isExtrait ? 2.8 : isWarmOrDark ? 2.2 : 1.1;
  const estimatedLongevityBonusHours = Number((oxidationRaw * maxBonus).toFixed(1));
  const preMacerationLongevityHours = Number(baseHours.toFixed(1));
  const postMacerationLongevityHours = Number((baseHours + estimatedLongevityBonusHours).toFixed(1));
  const liquidRichnessFactor = Number(
    Math.min(1, Math.max(0, oxidationRaw * (isWarmOrDark ? 1.0 : 0.65))).toFixed(2)
  );

  let phaseCode = 'W0–W1';
  let phaseTitle = 'Initiële Alcohol-Scherpte · Vers Geopend';
  let phaseSummary = `Eerste zuurstofcontact in de kopruimte. Topnoten van ${fragrance.name} openen fel en direct; zwaardere basismoleculen zijn nog gefragmenteerd.`;

  if (weeksElapsed >= 1.5 && weeksElapsed < 4) {
    phaseCode = 'W2–W3';
    phaseTitle = 'Midden-Oxidatie · Hartnoten Stabiliseren';
    phaseSummary = `Alcohol-rand verzacht merkbaar. Kruidige en zoete hart-akkoorden beginnen samen te smelten met een ronder mondgevoel op de huid.`;
  } else if (weeksElapsed >= 4 && weeksElapsed < 8) {
    phaseCode = 'W4–W7';
    phaseTitle = 'Volledige Hars-, Vanille- & Ambroxan-Integratie';
    phaseSummary = `Optimale Midden-Oosterse rijpingszone bereikt: scherpe overgangen verdwijnen en de vloeistof krijgt diepere kleurverzadiging en langere projectie.`;
  } else if (weeksElapsed >= 8) {
    phaseCode = 'W8+';
    phaseTitle = 'Diepe Rijpingsfase · Volledige Olfactorische Densiteit';
    phaseSummary = `Maximale stabiliteit in de flacon. Basisnoten en fixatieven domineren direct vanaf de eerste minuut met verhoogde huidhechting.`;
  }

  const curvePoints = [0, 1, 2, 3, 4, 6, 8, 10, 12].map((w) => {
    const d = w * 7;
    const ox = 1 - Math.exp(-maturationSpeed * d);
    return {
      week: w,
      sharpness: Math.round(Math.max(10, 84 - ox * (isWarmOrDark ? 70 : 62))),
      integration: Math.round(Math.min(98, 24 + ox * (isExtrait ? 74 : 68))),
    };
  });

  return {
    fragranceId: fragrance.id,
    daysElapsed,
    weeksElapsed,
    isUserLogged,
    firstSprayDate: loggedDateIso || null,
    purchaseDate: purchaseDateIso || null,
    daysOwned,
    phaseCode,
    phaseTitle,
    phaseSummary,
    oxidationPct,
    alcoholSharpnessPct,
    resinIntegrationPct,
    estimatedLongevityBonusHours,
    preMacerationLongevityHours,
    postMacerationLongevityHours,
    liquidRichnessFactor,
    curvePoints,
  };
}

/* ============================================================================
 * 2. 3D THERMAL ZONE BODY-MAPPING ENGINE
 * ========================================================================== */

export interface ThermalSprayRecommendation {
  ambientTempC: number;
  climateCategory: string;
  recommendedBaseSprays: number;
  recommendedTopSprays: number;
  baseEvaporationRate: string;
  topEvaporationRate: string;
  pulseZones: Array<{
    zoneName: string;
    role: 'base_anchor' | 'top_lift';
    placementType: string;
    sprayCount: number;
    rationale: string;
  }>;
  thermalAdvisory: string;
}

export function evaluateThermalBodyMapping(
  base: Fragrance,
  top: Fragrance,
  ambientTempC: number,
  environment: AmbientEnvironmentKey
): ThermalSprayRecommendation {
  const isExtrait = base.concentration.toLowerCase().includes('extrait');
  const clampedTemp = Math.max(-5, Math.min(30, ambientTempC));

  let climateCategory = 'Koel Buitenweer · Gecontroleerde Thermiek';
  let recommendedBaseSprays = isExtrait ? 1 : 2;
  let recommendedTopSprays = 3;
  let baseEvaporationRate = 'Traag (3–4 uur warmte-opbouw)';
  let topEvaporationRate = 'Matig (frisse luchtstroom draagt citrus)';

  if (clampedTemp <= 7) {
    climateCategory = 'Koude Winterwind · Hoge Luchtweerstand';
    recommendedBaseSprays = isExtrait ? 2 : 3;
    recommendedTopSprays = 3;
    baseEvaporationRate = 'Zeer traag · Vereist lichaamswarmte onder kleding';
    topEvaporationRate = 'Direct · Koudere lucht comprimeert de projectie';
  } else if (clampedTemp >= 19) {
    climateCategory = 'Warm Binnenklimaat · Versnelde Verdamping';
    recommendedBaseSprays = 1;
    recommendedTopSprays = 2;
    baseEvaporationRate = 'Snel · Hoge huidtemperatuur versterkt zoete harsen';
    topEvaporationRate = 'Zeer snel · Hoge volatiliteit op onbedekte huid';
  }

  const chestCount = Math.max(1, Math.ceil(recommendedBaseSprays * 0.6));
  const collarUnderCount = Math.max(0, recommendedBaseSprays - chestCount);
  const neckSideCount = Math.max(1, Math.ceil(recommendedTopSprays * 0.6));
  const outerwearCount = Math.max(1, recommendedTopSprays - neckSideCount);

  const pulseZones: ThermalSprayRecommendation['pulseZones'] = [
    {
      zoneName: 'Borstbeen & Hartzone (Onder Kleding)',
      role: 'base_anchor',
      placementType: 'High-Heat Pulse Point',
      sprayCount: chestCount,
      rationale: `${base.name} gebruikt directe kernwarmte voor langzame, constante praliné/hars-diffusie zonder de kamer te overweldigen.`,
    },
    ...(collarUnderCount > 0
      ? [
          {
            zoneName: 'Sleutelbeen & Onderkraag',
            role: 'base_anchor' as const,
            placementType: 'Buffered Thermal Trap',
            sprayCount: collarUnderCount,
            rationale:
              'Vangt opstijgende warmte op vlak voordat de geur via de kraagopening naar buiten treedt.',
          },
        ]
      : []),
    {
      zoneName: 'Zijkanten Hals & Achter de Oren',
      role: 'top_lift',
      placementType: 'Open-Airflow Zone',
      sprayCount: neckSideCount,
      rationale: `${top.name} komt direct in beweging met langsstromende lucht voor directe citrus-, gember- en thee-lift.`,
    },
    {
      zoneName: 'Buitenkraag / Jas-Revers',
      role: 'top_lift',
      placementType: 'Outerwear Textile Lock',
      sprayCount: outerwearCount,
      rationale:
        'Textielvezels vertragen de snelle verdamping van bergamot, mango en ambroxan met enkele uren.',
    },
  ];

  const thermalAdvisory =
    clampedTemp <= 7
      ? `Bij ${clampedTemp}°C (${environment === 'winter_night' ? 'Winternacht' : 'Koude lucht'}) verliest ${top.name} sneller draagkracht op open huid; verplaats 1 extra spray naar textiel/kraag en anker ${base.name} warm op het borstbeen.`
      : clampedTemp >= 19
      ? `Bij ${clampedTemp}°C verdampt ${base.name} agressiever; beperk de Base Anchor tot ${recommendedBaseSprays}× op de borst zodat de Top-Lift luchtig blijft.`
      : `Optimale thermische zone (${clampedTemp}°C): ${recommendedBaseSprays}× Base onder de kleding en ${recommendedTopSprays}× Top-Lift in open luchtstroom houdt de blend urenlang in evenwicht.`;

  return {
    ambientTempC: clampedTemp,
    climateCategory,
    recommendedBaseSprays,
    recommendedTopSprays,
    baseEvaporationRate,
    topEvaporationRate,
    pulseZones,
    thermalAdvisory,
  };
}

/* ============================================================================
 * 3. NICHE VS. ARABIAN DNA RADAR & VALUE MATRIX
 * ========================================================================== */

export interface RadarScores5Axis {
  sweetness: number; // 0-100
  spiceWood: number; // 0-100
  citrusFresh: number; // 0-100
  sillage: number; // 0-100
  costEfficiency: number; // 0-100
}

export interface NicheBenchmarkComparison {
  bottleId: string;
  benchmarkName: string;
  benchmarkHouse: string;
  dnaMatchNotes: string;
  structuralDelta: string;
  bottleEstPrice100mlEur: number;
  benchmarkEstPrice100mlEur: number;
  valueMultiplier: string;
  bottleScores: RadarScores5Axis;
  benchmarkScores: RadarScores5Axis;
}

export const RADAR_AXES: Array<{
  key: keyof RadarScores5Axis;
  label: string;
  shortLabel: string;
}> = [
  { key: 'sweetness', label: 'Sweetness & Gourmand', shortLabel: 'Sweetness' },
  { key: 'spiceWood', label: 'Spice / Wood Depth', shortLabel: 'Spice/Wood' },
  { key: 'citrusFresh', label: 'Citrus / Freshness', shortLabel: 'Citrus/Fresh' },
  { key: 'sillage', label: 'Sillage & Projection', shortLabel: 'Sillage' },
  { key: 'costEfficiency', label: 'Cost-per-mL Efficiency', shortLabel: 'Value/mL' },
];

export const NICHE_BENCHMARK_MAP: Record<string, NicheBenchmarkComparison> = {
  'fa-liquid-brun': {
    bottleId: 'fa-liquid-brun',
    benchmarkName: 'Althaïr',
    benchmarkHouse: 'Parfums de Marly',
    dnaMatchNotes:
      'Gedeeld DNA rond bourbon vanille, kaneel, kardemom, oranjebloesem-warmte en romige praliné.',
    structuralDelta:
      'Liquid Brun opent iets kruidiger met kaneel-guaiachout en projecteert steviger in de eerste 3 uur.',
    bottleEstPrice100mlEur: 42,
    benchmarkEstPrice100mlEur: 265,
    valueMultiplier: '6.3×',
    bottleScores: {
      sweetness: 88,
      spiceWood: 78,
      citrusFresh: 24,
      sillage: 86,
      costEfficiency: 90,
    },
    benchmarkScores: {
      sweetness: 85,
      spiceWood: 72,
      citrusFresh: 28,
      sillage: 80,
      costEfficiency: 22,
    },
  },
  'fa-royal-blend-sequoia': {
    bottleId: 'fa-royal-blend-sequoia',
    benchmarkName: "Angels' Share Paradis / Cognac Oak",
    benchmarkHouse: 'By Kilian (Cognac Niche Tier)',
    dnaMatchNotes:
      'Boozy cognac-karaf profiel met praliné, sandelhout en donkere fruitige eikenmos-ondertoon.',
    structuralDelta:
      'Séquoia brengt extra framboos-spanning en een geconcentreerde Extrait-basis voor lagere sprays.',
    bottleEstPrice100mlEur: 48,
    benchmarkEstPrice100mlEur: 340,
    valueMultiplier: '7.1×',
    bottleScores: {
      sweetness: 82,
      spiceWood: 88,
      citrusFresh: 18,
      sillage: 92,
      costEfficiency: 88,
    },
    benchmarkScores: {
      sweetness: 84,
      spiceWood: 86,
      citrusFresh: 16,
      sillage: 88,
      costEfficiency: 18,
    },
  },
  'lattafa-asad-bourbon': {
    bottleId: 'lattafa-asad-bourbon',
    benchmarkName: 'The Most Wanted Parfum / Sauvage Elixir Hybrid',
    benchmarkHouse: 'Azzaro / Dior Niche-Style',
    dnaMatchNotes:
      'Warme gekruide amber-bourbon structuur met donkere kruiden en stevig droog hout.',
    structuralDelta:
      'Minder scherp zoethout dan Sauvage Elixir; ronder en zoeter door de bourbon-vanille kern.',
    bottleEstPrice100mlEur: 32,
    benchmarkEstPrice100mlEur: 165,
    valueMultiplier: '5.2×',
    bottleScores: {
      sweetness: 74,
      spiceWood: 85,
      citrusFresh: 28,
      sillage: 84,
      costEfficiency: 93,
    },
    benchmarkScores: {
      sweetness: 70,
      spiceWood: 88,
      citrusFresh: 30,
      sillage: 89,
      costEfficiency: 35,
    },
  },
  'lattafa-khamrah-qahwa': {
    bottleId: 'lattafa-khamrah-qahwa',
    benchmarkName: "Angels' Share / Roasted Coffee Gourmand",
    benchmarkHouse: 'By Kilian (Gourmand Reference)',
    dnaMatchNotes:
      'Kaneel, dadels, tonkaboon en benzoë, versterkt met een uitgesproken gebrande Arabica-koffielaag.',
    structuralDelta:
      'Qahwa vervangt het lichte cognac-accent door bittere koffie, waardoor hij beter samengaat met citrus-lifts.',
    bottleEstPrice100mlEur: 34,
    benchmarkEstPrice100mlEur: 310,
    valueMultiplier: '9.1×',
    bottleScores: {
      sweetness: 90,
      spiceWood: 82,
      citrusFresh: 15,
      sillage: 94,
      costEfficiency: 95,
    },
    benchmarkScores: {
      sweetness: 92,
      spiceWood: 78,
      citrusFresh: 14,
      sillage: 86,
      costEfficiency: 19,
    },
  },
  'alhambra-jean-lowe-azure': {
    bottleId: 'alhambra-jean-lowe-azure',
    benchmarkName: 'Afternoon Swim',
    benchmarkHouse: 'Louis Vuitton',
    dnaMatchNotes:
      'Sappige Californische mandarijn, sprankelende bergamot, scherpe gember en schone ambergris.',
    structuralDelta:
      'Iets scherpere gemberbite en verrassend stevige ambergris-hechting op textiel als Top-Lift.',
    bottleEstPrice100mlEur: 29,
    benchmarkEstPrice100mlEur: 295,
    valueMultiplier: '10.2×',
    bottleScores: {
      sweetness: 32,
      spiceWood: 36,
      citrusFresh: 96,
      sillage: 74,
      costEfficiency: 97,
    },
    benchmarkScores: {
      sweetness: 30,
      spiceWood: 28,
      citrusFresh: 98,
      sillage: 66,
      costEfficiency: 16,
    },
  },
  'fa-vulcan-feu': {
    bottleId: 'fa-vulcan-feu',
    benchmarkName: 'God of Fire',
    benchmarkHouse: 'Stéphane Humbert Lucas',
    dnaMatchNotes:
      'Exotische groene mango, scherpe gemberwortel, citrusvonk en donkere hout-amber basis.',
    structuralDelta:
      'Vulcan Feu behoudt de sappige mango-gember explosie maar verankert steviger in ceder-amberhout.',
    bottleEstPrice100mlEur: 44,
    benchmarkEstPrice100mlEur: 290,
    valueMultiplier: '6.6×',
    bottleScores: {
      sweetness: 64,
      spiceWood: 62,
      citrusFresh: 86,
      sillage: 85,
      costEfficiency: 88,
    },
    benchmarkScores: {
      sweetness: 66,
      spiceWood: 60,
      citrusFresh: 88,
      sillage: 84,
      costEfficiency: 20,
    },
  },
  'arabiyat-marwa': {
    bottleId: 'arabiyat-marwa',
    benchmarkName: 'Imagination',
    benchmarkHouse: 'Louis Vuitton',
    dnaMatchNotes:
      'Zwarte theeblaadjes, frisse gember, bergamot en kristalhelder ambroxan.',
    structuralDelta:
      'Marwa accentueert de droge zwarte thee-structuur iets sterker, wat hem superieur maakt boven zware bases.',
    bottleEstPrice100mlEur: 45,
    benchmarkEstPrice100mlEur: 300,
    valueMultiplier: '6.7×',
    bottleScores: {
      sweetness: 38,
      spiceWood: 54,
      citrusFresh: 92,
      sillage: 82,
      costEfficiency: 89,
    },
    benchmarkScores: {
      sweetness: 42,
      spiceWood: 52,
      citrusFresh: 94,
      sillage: 84,
      costEfficiency: 17,
    },
  },
  'boss-limited': {
    bottleId: 'boss-limited',
    benchmarkName: 'Boss Bottled EDP / Spiced Apple Benchmark',
    benchmarkHouse: 'Hugo Boss (Designer Benchmark)',
    dnaMatchNotes:
      'Klassieke groene/rode appel, warme kaneel, sandelhout en toegankelijke vanille.',
    structuralDelta:
      'Minder dicht dan Midden-Oosterse extraits; ideaal als vertrouwd alledaags rustpunt.',
    bottleEstPrice100mlEur: 78,
    benchmarkEstPrice100mlEur: 95,
    valueMultiplier: '1.2×',
    bottleScores: {
      sweetness: 66,
      spiceWood: 64,
      citrusFresh: 46,
      sillage: 64,
      costEfficiency: 56,
    },
    benchmarkScores: {
      sweetness: 68,
      spiceWood: 65,
      citrusFresh: 45,
      sillage: 66,
      costEfficiency: 50,
    },
  },
  'coach-green': {
    bottleId: 'coach-green',
    benchmarkName: 'Green Aromatic Designer Benchmark',
    benchmarkHouse: 'Coach / Creed GIT Reference',
    dnaMatchNotes:
      'Sappige kiwi, bergamot, aromatische rozemarijn en fris cederhout-eikenmos.',
    structuralDelta:
      'Moderne fruitige kiwi-opening maakt deze veel speelser en lichter voor warme kantooruren.',
    bottleEstPrice100mlEur: 56,
    benchmarkEstPrice100mlEur: 245,
    valueMultiplier: '4.4×',
    bottleScores: {
      sweetness: 44,
      spiceWood: 42,
      citrusFresh: 84,
      sillage: 58,
      costEfficiency: 72,
    },
    benchmarkScores: {
      sweetness: 30,
      spiceWood: 56,
      citrusFresh: 86,
      sillage: 74,
      costEfficiency: 24,
    },
  },
  'larive-extreme': {
    bottleId: 'larive-extreme',
    benchmarkName: 'Sauvage EDT',
    benchmarkHouse: 'Dior',
    dnaMatchNotes:
      'Rechtlijnige bergamot, scherpe peper en mineraal ambroxan over lavendel-ceder.',
    structuralDelta:
      'Lichter en transparanter in het middenstuk, waardoor hij makkelijk opfrisbaar is over een warme basis.',
    bottleEstPrice100mlEur: 12,
    benchmarkEstPrice100mlEur: 125,
    valueMultiplier: '10.4×',
    bottleScores: {
      sweetness: 28,
      spiceWood: 48,
      citrusFresh: 82,
      sillage: 62,
      costEfficiency: 99,
    },
    benchmarkScores: {
      sweetness: 32,
      spiceWood: 55,
      citrusFresh: 88,
      sillage: 86,
      costEfficiency: 42,
    },
  },
  'larive-heroic': {
    bottleId: 'larive-heroic',
    benchmarkName: 'Stronger With You Intensely',
    benchmarkHouse: 'Emporio Armani',
    dnaMatchNotes:
      'Gekruide kastanje, warme vanille, kardemom en roze peper.',
    structuralDelta:
      'Luchtiger dan de Intensely EDP; prima basis voor tussenseizoen zonder overweldigende toffee-sillage.',
    bottleEstPrice100mlEur: 12,
    benchmarkEstPrice100mlEur: 118,
    valueMultiplier: '9.8×',
    bottleScores: {
      sweetness: 76,
      spiceWood: 66,
      citrusFresh: 26,
      sillage: 68,
      costEfficiency: 99,
    },
    benchmarkScores: {
      sweetness: 86,
      spiceWood: 74,
      citrusFresh: 22,
      sillage: 88,
      costEfficiency: 44,
    },
  },
};

export function getNicheBenchmarkForBottle(fragrance: Fragrance): NicheBenchmarkComparison {
  if (NICHE_BENCHMARK_MAP[fragrance.id]) {
    return NICHE_BENCHMARK_MAP[fragrance.id];
  }
  const heaviness = fragrance.heaviness ?? 6;
  const isFresh = fragrance.temp === 'Fris';
  return {
    bottleId: fragrance.id,
    benchmarkName: 'Haute-Parfumerie Reference',
    benchmarkHouse: 'Niche Tier Standard',
    dnaMatchNotes: `Gebaseerd op profielnoten: ${fragrance.notes.slice(0, 4).join(', ') || 'Onbekend'}.`,
    structuralDelta: 'Schatting op basis van concentratie, zwaarte en geurfamilie.',
    bottleEstPrice100mlEur: 45,
    benchmarkEstPrice100mlEur: 240,
    valueMultiplier: '5.3×',
    bottleScores: {
      sweetness: isFresh ? 38 : Math.min(92, heaviness * 9),
      spiceWood: Math.min(90, heaviness * 8 + 12),
      citrusFresh: isFresh ? 86 : 30,
      sillage: Math.min(94, 48 + heaviness * 4),
      costEfficiency: 82,
    },
    benchmarkScores: {
      sweetness: isFresh ? 40 : Math.min(90, heaviness * 8.5),
      spiceWood: Math.min(88, heaviness * 8 + 10),
      citrusFresh: isFresh ? 88 : 28,
      sillage: Math.min(90, 50 + heaviness * 3.5),
      costEfficiency: 24,
    },
  };
}

/* ============================================================================
 * 4. "SCENT-TO-FIT" WARDROBE & COLOR HARMONY MATCHER
 * ========================================================================== */

export interface WardrobeHarmonyResult {
  aestheticTitle: string;
  outfitRationale: string;
  fabricWeightSpec: string;
  silhouetteStyle: string;
  swatches: Array<{
    hex: string;
    name: string;
    garmentRole: string;
  }>;
  materialTags: string[];
}

export function computeScentToFitWardrobe(
  base: Fragrance,
  top: Fragrance,
  baseSprays: number,
  topSprays: number,
  ambientTempC: number,
  environment: AmbientEnvironmentKey
): WardrobeHarmonyResult {
  const isTopDominant = topSprays > baseSprays + 1 || environment === 'morning' || ambientTempC >= 18;
  const isCoffeeOrBoozy =
    base.id.includes('khamrah-qahwa') || base.id.includes('royal-blend');
  const isTropicalOrTea =
    top.id.includes('vulcan') || top.id.includes('marwa') || top.id.includes('coach-green');

  if (isTopDominant && !isCoffeeOrBoozy) {
    return {
      aestheticTitle: isTropicalOrTea
        ? 'Architectural Mineral Streetwear · Crisp Layering'
        : 'Ice-Blue Tailored Daylight · Clean Contrast',
      outfitRationale: `De dominante Top-Lift van ${top.name} (${top.notes.slice(0, 2).join(', ')}) vraagt om scherpe, lichte silhouetten die frisse citrus- en ambroxan-beweging ondersteunen boven een subtiele basis van ${base.name}.`,
      fabricWeightSpec: '140–220 gsm Crisp Cotton Poplin, Fine Merino & Brushed Technical Twill',
      silhouetteStyle: 'Relaxed Cropped Overshirt · Clean Wide-Leg Trouser · Minimal Sneaker',
      swatches: [
        { hex: '#F1F5F9', name: 'Crisp Chalk White', garmentRole: 'Basis Tee / Poplin Overhemd' },
        { hex: '#BAE6FD', name: 'Glacier Ice-Blue', garmentRole: 'Overshirt / Knit Accent' },
        { hex: '#1E293B', name: 'Midnight Slate Navy', garmentRole: 'Pantalon / Outerwear' },
      ],
      materialTags: ['140gsm Katoen Poplin', 'Geborsteld Staal', 'Matte Technisch Twill'],
    };
  }

  if (isCoffeeOrBoozy && ambientTempC <= 12) {
    return {
      aestheticTitle: 'Structured Espresso & Obsidian Wool · Winter Tailoring',
      outfitRationale: `De diepe hars-, koffie- en cognac-structuur van ${base.name} ontmoet de snijdende lift van ${top.name}. Zware geweven wol houdt de basis warm bij het lichaam terwijl sjaal/kraag de topnoten projecteert.`,
      fabricWeightSpec: '420–560 gsm Virgin Double-Faced Wool, Cashmere Blend & Full-Grain Leather',
      silhouetteStyle: 'Longline Structured Overcoat · Fine Turtleneck · Goodyear-Welted Boot',
      swatches: [
        { hex: '#18181B', name: 'Obsidian Charcoal', garmentRole: 'Longline Overcoat' },
        { hex: '#5C3A21', name: 'Roasted Espresso', garmentRole: 'Merino Coltrui / Knit' },
        { hex: '#C29B61', name: 'Cognac Camel Gold', garmentRole: 'Sjaal / Leren Accessoires' },
      ],
      materialTags: ['480gsm Scheerwol', 'Kasjmier Ribknit', 'Gepolijst Kalfsleer'],
    };
  }

  return {
    aestheticTitle: 'Warm Bronze & Midnight Utility · Transitional Smart-Casual',
    outfitRationale: `Een gebalanceerd 50/50 samenspel tussen de warmte van ${base.name} en de scherpte van ${top.name}. Warme aardetinten gecombineerd met diep marineblauw weerspiegelen het contrast in je flacons.`,
    fabricWeightSpec: '280–360 gsm Brushed Flannel, Heavyweight Loopback Jersey & Suede',
    silhouetteStyle: 'Structured Suede/Wool Blouson · Heavyweight Tee · Tapered Wool Trouser',
    swatches: [
      { hex: '#0F2442', name: 'Deep Midnight Navy', garmentRole: 'Jas / Tailored Overshirt' },
      { hex: '#9A5B25', name: 'Burnt Amber Suede', garmentRole: 'Textuur-laag / Sneaker' },
      { hex: '#E2E8F0', name: 'Cool Stone Chalk', garmentRole: 'Under-Layer Tee / Contrast' },
    ],
    materialTags: ['320gsm Wolflanel', 'Geborsteld Suède', 'Zware Jersey'],
  };
}

/* ============================================================================
 * 5. SKIN-CHEMISTRY CALIBRATION MATRIX
 * ========================================================================== */

export const DNA_FAMILY_LABELS: Record<
  DnaFamilyKey,
  { label: string; benchmark: string; description: string }
> = {
  green_fig_herbal: {
    label: 'Green Fig / Herbal Woody',
    benchmark: 'JPG Le Beau Paradise Garden · Coach Green · Rare Reef',
    description:
      'Vijgenblad, kiwi, munt en kruidige houtsoorten behouden uitzonderlijke huidbinding en sillage.',
  },
  citrus_ginger_tea: {
    label: 'Citrus / Ginger / Tea',
    benchmark: 'Jean Lowe Azure · Marwa · Mykonos Inception · Turathi Blue',
    description:
      'Scherpe gember, zwarte thee en bergamot-ambroxan snijden zuiver door warme harsbases.',
  },
  amber_vanilla_gourmand: {
    label: 'Amber / Bourbon Vanilla / Gourmand',
    benchmark: 'Liquid Brun · Royal Blend · Khamrah Qahwa · JPG Le Male Elixir',
    description:
      'Harsrijke vanille en specerijen die door lichaamswarmte urenlang langzaam uitstralen.',
  },
  woody_leather_oud: {
    label: 'Woody / Leather / Vetiver / Oud',
    benchmark: 'Rare Carbon · Bois de Vétiver · Asad Bourbon · Supremacy NOI',
    description:
      'Droge structuurnoten die zoetheid breken en diepte geven aan elk parfumprofiel.',
  },
  aquatic_edt: {
    label: 'Marine / Light Aquatic EDT',
    benchmark: 'La Rive Aqua · Jimmy Choo Man Aqua · Van Gils Frosted',
    description:
      'Lichte aquatische EDT-moleculen verdampen sneller en werken het best in meervoudige top-sprays.',
  },
};

export const DEFAULT_SKIN_CHEMISTRY_PROFILE: SkinChemistryProfile = {
  skinType: 'balanced',
  hydrationScore: 7,
  familyRetention: {
    green_fig_herbal: 9,
    citrus_ginger_tea: 7,
    amber_vanilla_gourmand: 8,
    woody_leather_oud: 8,
    aquatic_edt: 5,
  },
  calibrationNotes:
    'Groene vijg & aromatische houtsoorten (Paradise Garden / Coach Green) projecteren opvallend sterk en langdurig; lichte aquatische EDT-sprays hebben hogere dosering of ondersteuning op textiel nodig.',
  updatedAt: '2026-12-05',
};

export function classifyBottleDnaFamily(bottle: Fragrance): DnaFamilyKey {
  const joined = `${bottle.name} ${bottle.notes.join(' ')}`.toLowerCase();
  if (
    joined.includes('vijg') ||
    joined.includes('kiwi') ||
    joined.includes('paradise') ||
    joined.includes('coach green') ||
    joined.includes('rare reef') ||
    joined.includes('rozemarijn')
  ) {
    return 'green_fig_herbal';
  }
  if (
    joined.includes('gember') ||
    joined.includes('zwarte thee') ||
    joined.includes('mandarijn') ||
    joined.includes('grapefruit') ||
    joined.includes('marwa') ||
    joined.includes('inception') ||
    joined.includes('turathi')
  ) {
    return 'citrus_ginger_tea';
  }
  if (
    joined.includes('leer') ||
    joined.includes('vetiver') ||
    joined.includes('oud') ||
    joined.includes('eikenmos') ||
    joined.includes('tabak')
  ) {
    return 'woody_leather_oud';
  }
  if (
    bottle.concentration.toUpperCase() === 'EDT' &&
    (joined.includes('zeewater') || joined.includes('marien') || joined.includes('aqua') || joined.includes('frosted'))
  ) {
    return 'aquatic_edt';
  }
  return 'amber_vanilla_gourmand';
}

export interface SkinChemistryCompatibilityResult {
  compatibilityPct: number;
  baseFamily: DnaFamilyKey;
  topFamily: DnaFamilyKey;
  baseRetentionScore: number;
  topRetentionScore: number;
  expectedTotalHours: number;
  boostDeltaPct: number;
  insight: string;
}

export function computeSkinChemistryCompatibility(
  base: Fragrance,
  top: Fragrance,
  profile: SkinChemistryProfile
): SkinChemistryCompatibilityResult {
  const baseFamily = classifyBottleDnaFamily(base);
  const topFamily = classifyBottleDnaFamily(top);

  const skinModifier =
    profile.skinType === 'oily' ? 1.08 : profile.skinType === 'dry' ? 0.9 : 1.0;
  const hydrationModifier = 0.88 + profile.hydrationScore * 0.02;

  const baseRetention = profile.familyRetention[baseFamily] ?? 7;
  const topRetention = profile.familyRetention[topFamily] ?? 6;

  const rawCompat =
    ((baseRetention * 0.52 + topRetention * 0.48) / 10) *
    94 *
    skinModifier *
    hydrationModifier;

  const compatibilityPct = Math.round(Math.max(42, Math.min(99, rawCompat)));
  const boostDeltaPct = Math.round((compatibilityPct - 74) * 0.8);

  const baseLongevityBase = base.concWeight >= 4 ? 11.5 : base.concWeight >= 2 ? 8.5 : 5.5;
  const topBoostHours = topRetention >= 8 ? 1.4 : topRetention >= 6 ? 0.7 : 0.2;
  const expectedTotalHours = Number(
    Math.max(
      4.5,
      Math.min(16, (baseLongevityBase + topBoostHours) * skinModifier * hydrationModifier)
    ).toFixed(1)
  );

  const topFamilyMeta = DNA_FAMILY_LABELS[topFamily];
  const baseFamilyMeta = DNA_FAMILY_LABELS[baseFamily];

  let insight = `Huidprofiel (${profile.skinType === 'oily' ? 'Vettig' : profile.skinType === 'dry' ? 'Droog' : 'Gebalanceerd'} · hydratatie ${profile.hydrationScore}/10) draagt ${baseFamilyMeta.label} op ${baseRetention}/10 en ${topFamilyMeta.label} op ${topRetention}/10.`;
  if (topFamily === 'green_fig_herbal' && topRetention >= 8) {
    insight = `Top-match op huidchemie: ${top.name} valt in ${topFamilyMeta.label} (${topRetention}/10), waardoor de groene lift uren langer actief blijft boven ${base.name}.`;
  } else if (topFamily === 'aquatic_edt' && topRetention <= 5) {
    insight = `Snelle verdamping gedetecteerd voor ${top.name} (${topFamilyMeta.label}: ${topRetention}/10). Verplaats 1–2 sprays naar de kraag of kleding om de frisheid vast te houden.`;
  }

  return {
    compatibilityPct,
    baseFamily,
    topFamily,
    baseRetentionScore: baseRetention,
    topRetentionScore: topRetention,
    expectedTotalHours,
    boostDeltaPct,
    insight,
  };
}

/* ============================================================================
 * 6. NICHE STYLE TARGET ENGINE (Maison Crivelli · PdM · Creed · Nishane)
 * ========================================================================== */

export type NicheTargetHouseId =
  | 'maison-crivelli'
  | 'pdm-green'
  | 'pdm-warm'
  | 'creed'
  | 'nishane';

export interface StyleTargetSpec {
  id: NicheTargetHouseId;
  houseName: string;
  targetLineLabel: string;
  referenceFragrances: string;
  architecturalSignature: string;
  contrastRuleNote: string;
  accentColor: string;
  baseId: string;
  topId: string;
  ownedAltBaseId: string;
  ownedAltTopId: string;
  baseSprays: number;
  topSprays: number;
  placementRecipe: string;
  expectedCharacter: string;
  syrupFreeConstraint: boolean;
}

export const NICHE_STYLE_TARGETS: StyleTargetSpec[] = [
  {
    id: 'maison-crivelli',
    houseName: 'Maison Crivelli',
    targetLineLabel: 'High-Voltage Fruit, Spice & Dark Wood Contrast',
    referenceFragrances: 'Oud Maracujá · Hibiscus Mahajád · Bois Datchaï',
    architecturalSignature:
      'Explosieve tropische of bessen-opening rechtstreeks bovenop donker leer, eikenmos en harsig hout zonder stroperigheid.',
    contrastRuleNote:
      'Zet 1 krachtige spray leer/cognac onder 3 sprays scherpe mango-gember voor maximale Crivelli-spanning.',
    accentColor: '#f59e0b',
    baseId: 'fa-royal-blend-sequoia',
    topId: 'fa-vulcan-feu',
    ownedAltBaseId: 'larive-heroic',
    ownedAltTopId: 'jpg-paradise-garden',
    baseSprays: 1,
    topSprays: 3,
    placementRecipe: '1× Borstbeen (Base) + 2× Halszijden & 1× Nek (Top-Lift)',
    expectedCharacter:
      'Sappige mango en gember botsen gecontroleerd op donkere cognac, framboos en eikenmos.',
    syrupFreeConstraint: true,
  },
  {
    id: 'pdm-green',
    houseName: 'Parfums de Marly (Green / Fresh)',
    targetLineLabel: 'Crisp Orchard, Green Fig & Mineral Wood',
    referenceFragrances: 'Greenley · Sedley · Percival',
    architecturalSignature:
      'Knisperende groene appel, kiwi en vijgenblad ondersteund door schone ambroxan, munt en helder cederhout.',
    contrastRuleNote:
      'Gebruikt jouw uitzonderlijk hoge groene huidchemie (Green Fig/Herbal 9/10) zonder zoete gourmand-basis.',
    accentColor: '#22c55e',
    baseId: 'larive-extreme',
    topId: 'coach-green',
    ownedAltBaseId: 'larive-extreme',
    ownedAltTopId: 'jpg-paradise-garden',
    baseSprays: 2,
    topSprays: 3,
    placementRecipe: '2× Sleutelbeen (Mineral Bridge) + 3× Halszijden/Polsen (Green Top)',
    expectedCharacter:
      'Sprankelende groene energie van kiwi, bergamot en rozemarijn over schoon ambroxan-cederhout.',
    syrupFreeConstraint: true,
  },
  {
    id: 'pdm-warm',
    houseName: 'Parfums de Marly (Warm / Spiced)',
    targetLineLabel: 'Aristocratic Bourbon Vanilla, Cardamom & Crisp Spice',
    referenceFragrances: 'Althaïr · Layton · Carlisle',
    architecturalSignature:
      'Romige bourbon-vanille, kaneel en kardemom opgetild met een lichte thee- of appel-frisheid zodat het chic en luchtig blijft.',
    contrastRuleNote:
      'Liquid Brun of Historic Sahara levert het exacte Althaïr-akkoord; voeg Marwa of Inception toe voor Layton-achtige verfijning.',
    accentColor: '#d4af37',
    baseId: 'fa-liquid-brun',
    topId: 'arabiyat-marwa',
    ownedAltBaseId: 'boss-limited',
    ownedAltTopId: 'coach-green',
    baseSprays: 2,
    topSprays: 2,
    placementRecipe: '2× Borstbeen onder overhemd (Bourbon Base) + 2× Halszijden (Tea/Bergamot Lift)',
    expectedCharacter:
      'Koninklijke bourbon vanille & praliné met een sprankelende zwarte thee- en bergamothalo.',
    syrupFreeConstraint: false,
  },
  {
    id: 'creed',
    houseName: 'Creed (Zero Gourmand Syrup)',
    targetLineLabel: 'Crisp Pineapple, Birch, Black Tea & Salty Ambergris',
    referenceFragrances: 'Aventus · Silver Mountain Water · Virgin Island Water',
    architecturalSignature:
      'Knisperende ananas, limoen en bergamot over rokerige berk en zoute ambergris—strikt nul vanille- of karamelsiroop.',
    contrastRuleNote:
      'Syrup-Free Regel actief: uitsluitend droge hout-, eikenmos- of thee-structuren worden toegelaten.',
    accentColor: '#38bdf8',
    baseId: 'afnan-supremacy-silver',
    topId: 'mykonos-empire',
    ownedAltBaseId: 'larive-extreme',
    ownedAltTopId: 'larive-aqua',
    baseSprays: 2,
    topSprays: 3,
    placementRecipe: '2× Borst/Sleutelbeen (Birch/Oakmoss) + 3× Schouders/Hals (Citrus/Lime Lift)',
    expectedCharacter:
      'Droge, elegante ananas-berk en zoute zeelucht met aristocratische frisheid voor overdag.',
    syrupFreeConstraint: true,
  },
  {
    id: 'nishane',
    houseName: 'Nishane',
    targetLineLabel: 'Dense Extrait Projection · Ginger, Oakmoss & Spiced Citrus',
    referenceFragrances: 'Hacivat · Ani · Wulong Cha',
    architecturalSignature:
      'Extrait-concentratie waar scherpe bergamot en gember keihard samengaan met eikenmos of donkere specerijen.',
    contrastRuleNote:
      'Beperk basis tot max. 1–2 sprays; de Extrait-dichtheid draagt probleemloos meer dan 11 uur.',
    accentColor: '#eab308',
    baseId: 'matrix-base-39-afnan-supremacy-not-only-intense',
    topId: 'mykonos-sorrento',
    ownedAltBaseId: 'matrix-base-7-jean-paul-gaultier-le-male-elixir',
    ownedAltTopId: 'larive-extreme',
    baseSprays: 1,
    topSprays: 3,
    placementRecipe: '1× Borstbeen (Dense Extrait Anchor) + 3× Hals & Nek (Vibrato Citrus Lift)',
    expectedCharacter:
      'Explosieve grapefruit, gember en zwarte bes verankerd in eikenmos, saffraan en patchouli.',
    syrupFreeConstraint: true,
  },
];

export interface EvaluatedStyleTarget {
  spec: StyleTargetSpec;
  baseBottle: Fragrance;
  topBottle: Fragrance;
  usedOwnedBench: boolean;
  dnaMatchPct: number;
  skinCompatPct: number;
  totalSprays: number;
}

export function evaluateStyleTargetRecipe(
  spec: StyleTargetSpec,
  bottles: Fragrance[],
  skinProfile: SkinChemistryProfile,
  preferOwnedOnly: boolean
): EvaluatedStyleTarget | null {
  const findById = (id: string) => bottles.find((b) => b.id === id);

  let baseBottle = preferOwnedOnly ? findById(spec.ownedAltBaseId) : findById(spec.baseId);
  let topBottle = preferOwnedOnly ? findById(spec.ownedAltTopId) : findById(spec.topId);

  if (!baseBottle) baseBottle = findById(spec.baseId) || bottles[0];
  if (!topBottle) topBottle = findById(spec.topId) || bottles[1] || bottles[0];

  if (!baseBottle || !topBottle) return null;

  const skinEval = computeSkinChemistryCompatibility(baseBottle, topBottle, skinProfile);
  const usedOwnedBench = Boolean(baseBottle.owned && topBottle.owned);
  const dnaMatchPct = preferOwnedOnly && !usedOwnedBench ? 78 : preferOwnedOnly ? 83 : 94;

  return {
    spec,
    baseBottle,
    topBottle,
    usedOwnedBench,
    dnaMatchPct,
    skinCompatPct: skinEval.compatibilityPct,
    totalSprays: spec.baseSprays + spec.topSprays,
  };
}

/* ============================================================================
 * 7. ANATOMICAL 8-ZONE SPRAY-ZONE BODY MAP EVALUATOR
 * ========================================================================== */

export interface SprayZoneMeta {
  id: SprayZoneId;
  label: string;
  englishLabel: string;
  region: SprayZoneRegion;
  thermalRole: 'base_anchor' | 'top_lift' | 'balanced';
  thermalHint: string;
  evaporationSpeed: string;
  svgCoords: { x: number; y: number };
}

export const SPRAY_ZONES_META: SprayZoneMeta[] = [
  {
    id: 'chest',
    label: 'Center Chest (Borstbeen)',
    englishLabel: 'Center Chest',
    region: 'CORE',
    thermalRole: 'base_anchor',
    thermalHint: 'Hoogste kernwarmte onder kleding; ideale ankerplek voor zware bases zonder overheersing.',
    evaporationSpeed: 'Traag · Gecontroleerde afgifte',
    svgCoords: { x: 150, y: 155 },
  },
  {
    id: 'collarbone_l',
    label: 'Left Collarbone',
    englishLabel: 'L Collarbone',
    region: 'CORE',
    thermalRole: 'balanced',
    thermalHint: 'Linker sleutelbeen onder de kraag voor opstijgende warmte en naadloze hartfusie.',
    evaporationSpeed: 'Matig · Opstijgende kraagwarmte',
    svgCoords: { x: 112, y: 112 },
  },
  {
    id: 'collarbone_r',
    label: 'Right Collarbone',
    englishLabel: 'R Collarbone',
    region: 'CORE',
    thermalRole: 'balanced',
    thermalHint: 'Rechter sleutelbeen voor symmetrische hartprojectie langs de revers.',
    evaporationSpeed: 'Matig · Opstijgende kraagwarmte',
    svgCoords: { x: 188, y: 112 },
  },
  {
    id: 'neck_l',
    label: 'Left Neck (Open Airflow)',
    englishLabel: 'Left Neck',
    region: 'UPPER',
    thermalRole: 'top_lift',
    thermalHint: 'Open luchtstroom links rond het gezicht; gereserveerd voor citrus, thee, gember en vijg.',
    evaporationSpeed: 'Snel · Directe projectie',
    svgCoords: { x: 128, y: 80 },
  },
  {
    id: 'neck_r',
    label: 'Right Neck (Open Airflow)',
    englishLabel: 'Right Neck',
    region: 'UPPER',
    thermalRole: 'top_lift',
    thermalHint: 'Open luchtstroom rechts; vermijd zware Extraits/Gourmands hier om cloying te voorkomen.',
    evaporationSpeed: 'Snel · Directe projectie',
    svgCoords: { x: 172, y: 80 },
  },
  {
    id: 'nape',
    label: 'Nape of Neck (Sillage Trail)',
    englishLabel: 'Nape',
    region: 'UPPER',
    thermalRole: 'top_lift',
    thermalHint: 'Achterzijde nek voor een zuiver sillage-spoor bij beweging zonder neusvermoeidheid.',
    evaporationSpeed: 'Stabiel · Langdurig sillage-spoor',
    svgCoords: { x: 150, y: 52 },
  },
  {
    id: 'wrist_l',
    label: 'Left Wrist (Pulse Point)',
    englishLabel: 'Left Wrist',
    region: 'PULSE',
    thermalRole: 'balanced',
    thermalHint: 'Dynamische gebaren-aura links; nooit wrijven om de topnoten intact te houden.',
    evaporationSpeed: 'Gemiddeld · Actieve luchtstroom',
    svgCoords: { x: 52, y: 245 },
  },
  {
    id: 'wrist_r',
    label: 'Right Wrist (Pulse Point)',
    englishLabel: 'Right Wrist',
    region: 'PULSE',
    thermalRole: 'balanced',
    thermalHint: 'Dynamische gebaren-aura rechts; ideaal voor citrus-lifts en snelle polstests.',
    evaporationSpeed: 'Gemiddeld · Actieve luchtstroom',
    svgCoords: { x: 248, y: 245 },
  },
];

export const DEFAULT_SPRAY_ZONE_ALLOCATION: SprayZoneAllocation = {
  chest: { baseSprays: 1, topSprays: 0 },
  collarbone_l: { baseSprays: 0, topSprays: 1 },
  collarbone_r: { baseSprays: 0, topSprays: 1 },
  neck_l: { baseSprays: 0, topSprays: 1 },
  neck_r: { baseSprays: 0, topSprays: 0 },
  nape: { baseSprays: 0, topSprays: 0 },
  wrist_l: { baseSprays: 0, topSprays: 0 },
  wrist_r: { baseSprays: 0, topSprays: 0 },
};

export interface AnatomicalZoneEvaluation {
  totalBaseSprays: number;
  totalTopSprays: number;
  totalSprays: number;
  sillageRadiusMeters: number;
  cloyingRiskLevel: 'Laag' | 'Matig' | 'Hoog';
  cloyingRiskAlert: string | null;
  activeZonesCount: number;
  placementSummary: string;
}

export function evaluateAnatomicalZoneSprays(
  allocation: SprayZoneAllocation,
  base: Fragrance,
  top: Fragrance,
  ambientTempC: number
): AnatomicalZoneEvaluation {
  let totalBaseSprays = 0;
  let totalTopSprays = 0;
  let activeZonesCount = 0;
  let upperAnchorCount = 0;

  for (const zone of SPRAY_ZONES_META) {
    const entry = allocation[zone.id] || { baseSprays: 0, topSprays: 0 };
    const sum = entry.baseSprays + entry.topSprays;
    if (sum > 0) activeZonesCount += 1;
    totalBaseSprays += entry.baseSprays;
    totalTopSprays += entry.topSprays;
    if (zone.region === 'UPPER') {
      upperAnchorCount += entry.baseSprays;
    }
  }

  const totalSprays = totalBaseSprays + totalTopSprays;
  const baseWeight = base.heaviness ?? 7;
  const isExtrait =
    base.concentration.toLowerCase().includes('extrait') ||
    base.concentration.toLowerCase().includes('elixir');

  const tempMultiplier = ambientTempC >= 20 ? 1.18 : ambientTempC <= 7 ? 0.88 : 1.0;
  const rawSillage =
    (totalBaseSprays * (0.28 + baseWeight * 0.025) + totalTopSprays * 0.24) * tempMultiplier;
  const sillageRadiusMeters = Number(
    Math.max(0.35, Math.min(3.4, rawSillage)).toFixed(2)
  );

  let cloyingRiskLevel: AnatomicalZoneEvaluation['cloyingRiskLevel'] = 'Laag';
  let cloyingRiskAlert: string | null = null;

  if (upperAnchorCount >= 2 || (isExtrait && totalBaseSprays >= 3) || (totalBaseSprays >= 3 && ambientTempC >= 19)) {
    cloyingRiskLevel = 'Hoog';
    cloyingRiskAlert =
      upperAnchorCount >= 2
        ? `Hoog cloying-risico: ${upperAnchorCount}× ${base.name} in UPPER-zones (Hals/Nek) zit te dicht bij de neus. Verplaats de Base Anchor naar Chest/Collarbone.`
        : `Hoog cloying-risico: ${totalBaseSprays}× ${base.name} (${base.concentration}) bij ${ambientTempC}°C overstemt ${top.name}. Beperk de basis tot 1–2 borst-sprays.`;
  } else if (totalSprays >= 7 || (totalBaseSprays > totalTopSprays && baseWeight >= 8)) {
    cloyingRiskLevel = 'Matig';
    cloyingRiskAlert = `Matig cloying-risico: ${totalSprays} totale sprays (${totalBaseSprays}× Base / ${totalTopSprays}× Top). Verhoog de Top-Lift verhouding of schrap 1 basis-spray in kleine ruimtes.`;
  }

  const placementSummary =
    totalSprays === 0
      ? 'Klik op een lichaamszone om Base Anchor of Top-Lift sprays toe te wijzen.'
      : `${totalBaseSprays}× ${base.name} (anker) + ${totalTopSprays}× ${top.name} (lift) verdeeld over ${activeZonesCount} zone(s).`;

  return {
    totalBaseSprays,
    totalTopSprays,
    totalSprays,
    sillageRadiusMeters,
    cloyingRiskLevel,
    cloyingRiskAlert,
    activeZonesCount,
    placementSummary,
  };
}

/* ============================================================================
 * 8. 6-AXIS OLFACTORY VECTORS, 14H TELEMETRY ENGINE & ROYAL NICHE PRESETS
 * ========================================================================== */

const CURATED_OLFACTORY_VECTORS: Record<string, OlfactoryVectors> = {
  'jpg-paradise-garden': { freshGreen: 9.6, citrusAquatic: 7.4, woodyEarthy: 6.2, spicyResinous: 3.5, sweetGourmand: 5.4, leatherSmoky: 1.0 },
  'coach-green': { freshGreen: 9.2, citrusAquatic: 6.8, woodyEarthy: 6.5, spicyResinous: 3.0, sweetGourmand: 2.2, leatherSmoky: 0.8 },
  'larive-aqua': { freshGreen: 6.5, citrusAquatic: 9.4, woodyEarthy: 4.5, spicyResinous: 2.0, sweetGourmand: 1.2, leatherSmoky: 0.5 },
  'larive-extreme': { freshGreen: 5.2, citrusAquatic: 6.0, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 2.5, leatherSmoky: 4.8 },
  'larive-heroic': { freshGreen: 2.2, citrusAquatic: 1.5, woodyEarthy: 4.5, spicyResinous: 7.5, sweetGourmand: 8.4, leatherSmoky: 2.0 },
  'boss-limited': { freshGreen: 4.8, citrusAquatic: 4.2, woodyEarthy: 7.2, spicyResinous: 6.8, sweetGourmand: 5.5, leatherSmoky: 1.5 },
  'matrix-base-7-jean-paul-gaultier-le-male-elixir': { freshGreen: 2.5, citrusAquatic: 1.0, woodyEarthy: 4.2, spicyResinous: 7.2, sweetGourmand: 9.6, leatherSmoky: 4.5 },
  'jpg-lemale-elixir': { freshGreen: 2.5, citrusAquatic: 1.0, woodyEarthy: 4.2, spicyResinous: 7.2, sweetGourmand: 9.6, leatherSmoky: 4.5 },
  'theom-royal-affair': { freshGreen: 1.2, citrusAquatic: 1.5, woodyEarthy: 5.8, spicyResinous: 8.4, sweetGourmand: 8.8, leatherSmoky: 2.2 },
  'theom-heavens-reserve': { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 6.2, spicyResinous: 8.6, sweetGourmand: 9.4, leatherSmoky: 2.8 },
  'lattafa-khamrah': { freshGreen: 0.5, citrusAquatic: 1.2, woodyEarthy: 5.5, spicyResinous: 8.8, sweetGourmand: 9.7, leatherSmoky: 2.0 },
  'lattafa-khamrah-qahwa': { freshGreen: 0.6, citrusAquatic: 1.0, woodyEarthy: 6.2, spicyResinous: 9.0, sweetGourmand: 9.2, leatherSmoky: 4.4 },
  'lattafa-asad-bourbon': { freshGreen: 1.4, citrusAquatic: 1.6, woodyEarthy: 6.8, spicyResinous: 8.6, sweetGourmand: 8.0, leatherSmoky: 3.8 },
  'fa-liquid-brun': { freshGreen: 1.4, citrusAquatic: 1.8, woodyEarthy: 6.6, spicyResinous: 8.5, sweetGourmand: 9.1, leatherSmoky: 2.4 },
  'fa-royal-blend-sequoia': { freshGreen: 1.0, citrusAquatic: 1.4, woodyEarthy: 7.8, spicyResinous: 8.4, sweetGourmand: 8.5, leatherSmoky: 4.8 },
  'alhambra-jean-lowe-azure': { freshGreen: 6.2, citrusAquatic: 9.6, woodyEarthy: 4.4, spicyResinous: 4.2, sweetGourmand: 2.0, leatherSmoky: 0.8 },
  'fa-vulcan-feu': { freshGreen: 6.6, citrusAquatic: 8.4, woodyEarthy: 5.8, spicyResinous: 5.2, sweetGourmand: 5.6, leatherSmoky: 1.6 },
  'arabiyat-marwa': { freshGreen: 7.6, citrusAquatic: 9.1, woodyEarthy: 6.0, spicyResinous: 4.8, sweetGourmand: 2.2, leatherSmoky: 1.8 },
  'kl-bois-de-vetiver': { freshGreen: 7.4, citrusAquatic: 7.2, woodyEarthy: 8.8, spicyResinous: 3.5, sweetGourmand: 1.4, leatherSmoky: 2.6 },
  'jimmy-choo-man-aqua': { freshGreen: 6.8, citrusAquatic: 9.1, woodyEarthy: 5.2, spicyResinous: 3.6, sweetGourmand: 1.8, leatherSmoky: 0.8 },
  'chanel-allure-homme-sport': { freshGreen: 5.0, citrusAquatic: 8.8, woodyEarthy: 5.4, spicyResinous: 4.0, sweetGourmand: 5.2, leatherSmoky: 0.6 },
  'armani-code': { freshGreen: 2.5, citrusAquatic: 4.0, woodyEarthy: 6.8, spicyResinous: 7.2, sweetGourmand: 6.8, leatherSmoky: 6.4 },
  'tommy-hilfiger-tommy': { freshGreen: 8.0, citrusAquatic: 7.8, woodyEarthy: 3.5, spicyResinous: 2.2, sweetGourmand: 3.0, leatherSmoky: 0.4 },
  'van-gils-frosted': { freshGreen: 6.6, citrusAquatic: 8.4, woodyEarthy: 4.6, spicyResinous: 2.4, sweetGourmand: 1.5, leatherSmoky: 0.5 },
  'jawhara-sweet-dates': { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 4.8, spicyResinous: 6.5, sweetGourmand: 9.5, leatherSmoky: 1.5 },
  'jawhara-golden-nectar': { freshGreen: 4.2, citrusAquatic: 6.4, woodyEarthy: 4.5, spicyResinous: 2.5, sweetGourmand: 6.5, leatherSmoky: 0.5 },
  'swiss-arabian-shaghaf-oud': { freshGreen: 0.5, citrusAquatic: 0.5, woodyEarthy: 8.2, spicyResinous: 9.0, sweetGourmand: 8.5, leatherSmoky: 7.4 },
  'afnan-rare-reef': { freshGreen: 9.4, citrusAquatic: 8.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 5.2, leatherSmoky: 1.2 },
  'afnan-historic-sahara': { freshGreen: 1.5, citrusAquatic: 2.2, woodyEarthy: 6.4, spicyResinous: 8.6, sweetGourmand: 8.9, leatherSmoky: 2.2 },
  'afnan-stardust': { freshGreen: 3.2, citrusAquatic: 7.6, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 7.8, leatherSmoky: 2.5 },
  'afnan-rare-carbon': { freshGreen: 4.5, citrusAquatic: 1.2, woodyEarthy: 8.4, spicyResinous: 6.2, sweetGourmand: 1.8, leatherSmoky: 9.4 },
  'afnan-9pm': { freshGreen: 2.0, citrusAquatic: 3.2, woodyEarthy: 3.8, spicyResinous: 6.5, sweetGourmand: 9.2, leatherSmoky: 1.2 },
  'afnan-9pm-elixir': { freshGreen: 1.8, citrusAquatic: 1.4, woodyEarthy: 7.2, spicyResinous: 8.8, sweetGourmand: 6.8, leatherSmoky: 7.6 },
  'afnan-9pm-rebel': { freshGreen: 7.2, citrusAquatic: 6.8, woodyEarthy: 7.8, spicyResinous: 3.5, sweetGourmand: 5.6, leatherSmoky: 3.2 },
  'afnan-turathi-electric': { freshGreen: 6.5, citrusAquatic: 9.0, woodyEarthy: 5.2, spicyResinous: 2.8, sweetGourmand: 2.4, leatherSmoky: 0.8 },
  'afnan-turathi-blue': { freshGreen: 5.5, citrusAquatic: 9.2, woodyEarthy: 6.6, spicyResinous: 4.5, sweetGourmand: 2.2, leatherSmoky: 1.5 },
  'afnan-supremacy-silver': { freshGreen: 6.8, citrusAquatic: 7.4, woodyEarthy: 7.6, spicyResinous: 3.4, sweetGourmand: 3.2, leatherSmoky: 5.8 },
  'matrix-base-39-afnan-supremacy-not-only-intense': { freshGreen: 6.4, citrusAquatic: 6.5, woodyEarthy: 8.8, spicyResinous: 5.6, sweetGourmand: 2.8, leatherSmoky: 6.5 },
  'afnan-supremacy-noi': { freshGreen: 6.4, citrusAquatic: 6.5, woodyEarthy: 8.8, spicyResinous: 5.6, sweetGourmand: 2.8, leatherSmoky: 6.5 },
  'afnan-9am-dive': { freshGreen: 7.5, citrusAquatic: 8.8, woodyEarthy: 5.8, spicyResinous: 3.8, sweetGourmand: 2.6, leatherSmoky: 2.0 },
  'mykonos-inception': { freshGreen: 7.8, citrusAquatic: 9.4, woodyEarthy: 6.2, spicyResinous: 4.8, sweetGourmand: 2.4, leatherSmoky: 1.8 },
  'mykonos-sorrento': { freshGreen: 7.4, citrusAquatic: 9.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 2.5, leatherSmoky: 0.8 },
  'mykonos-glitch': { freshGreen: 7.2, citrusAquatic: 8.5, woodyEarthy: 7.8, spicyResinous: 4.0, sweetGourmand: 2.6, leatherSmoky: 4.4 },
  'mykonos-slow-living': { freshGreen: 7.0, citrusAquatic: 9.0, woodyEarthy: 4.0, spicyResinous: 1.8, sweetGourmand: 2.2, leatherSmoky: 0.4 },
  'mykonos-dreamscape': { freshGreen: 5.8, citrusAquatic: 7.5, woodyEarthy: 6.8, spicyResinous: 5.5, sweetGourmand: 6.4, leatherSmoky: 3.2 },
  'mykonos-empire': { freshGreen: 6.8, citrusAquatic: 9.5, woodyEarthy: 3.2, spicyResinous: 2.5, sweetGourmand: 4.8, leatherSmoky: 0.4 },
  'mykonos-on-the-rocks': { freshGreen: 1.4, citrusAquatic: 2.0, woodyEarthy: 6.2, spicyResinous: 8.5, sweetGourmand: 8.8, leatherSmoky: 2.0 },
  'mykonos-reflection': { freshGreen: 6.5, citrusAquatic: 9.4, woodyEarthy: 5.0, spicyResinous: 3.8, sweetGourmand: 2.8, leatherSmoky: 0.8 },
  'mykonos-bonfire-vanilla': { freshGreen: 1.0, citrusAquatic: 0.8, woodyEarthy: 8.2, spicyResinous: 7.8, sweetGourmand: 8.0, leatherSmoky: 8.6 },
  'mykonos-untamed': { freshGreen: 6.8, citrusAquatic: 7.6, woodyEarthy: 7.4, spicyResinous: 3.0, sweetGourmand: 4.2, leatherSmoky: 1.4 },
};

export function getBottleOlfactoryVectors(bottle: Fragrance): OlfactoryVectors {
  if (bottle.vectors) return bottle.vectors;
  if (CURATED_OLFACTORY_VECTORS[bottle.id]) {
    return CURATED_OLFACTORY_VECTORS[bottle.id];
  }

  const joined = `${bottle.name} ${bottle.notes.join(' ')} ${bottle.inspiredBy || ''}`.toLowerCase();
  const heaviness = bottle.heaviness ?? (bottle.temp === 'Fris' ? 4 : bottle.temp === 'Donker' ? 8 : 6);
  const isFresh = bottle.temp === 'Fris';
  const isDark = bottle.temp === 'Donker';

  const hasGreen = /vijg|kiwi|munt|groen|basilicum|rozemarijn|salie|thee|ananas|appel/.test(joined);
  const hasCitrus = /bergamot|citroen|mandarijn|grapefruit|limoen|zeewater|marien|aquat|ambroxan|ambergris/.test(joined);
  const hasWood = /ceder|sandel|vetiver|eikenmos|hout|berk|patchouli|guaiac|cipres/.test(joined);
  const hasSpice = /kaneel|kardemom|peper|gember|saffraan|nootmuskaat|kruid|wierook|hars|benzo/.test(joined);
  const hasSweet = /vanille|praline|dadels|honing|karamel|tonka|suiker|cognac|koffie|kers|mango|toffee/.test(joined);
  const hasLeatherSmoke = /leer|oud|tabak|rook|berk|labdanum|cistus|castoreum/.test(joined);

  return {
    freshGreen: Number(Math.min(9.5, (hasGreen ? 7.2 : isFresh ? 6.0 : 2.1)).toFixed(1)),
    citrusAquatic: Number(Math.min(9.6, (hasCitrus ? 7.8 : isFresh ? 7.4 : 2.0)).toFixed(1)),
    woodyEarthy: Number(Math.min(9.4, (hasWood ? 6.8 + heaviness * 0.16 : 4.2 + heaviness * 0.2)).toFixed(1)),
    spicyResinous: Number(Math.min(9.5, (hasSpice ? 6.4 + heaviness * 0.22 : isDark ? 6.8 : 3.2)).toFixed(1)),
    sweetGourmand: Number(Math.min(9.7, (hasSweet ? 6.6 + heaviness * 0.22 : isFresh ? 2.6 : 5.4)).toFixed(1)),
    leatherSmoky: Number(Math.min(9.5, (hasLeatherSmoke ? 6.8 + heaviness * 0.18 : isDark ? 5.6 : 1.4)).toFixed(1)),
  };
}

export function getBottleSkinScore(bottle: Fragrance): number {
  if (typeof bottle.skinChemistryScore === 'number') return bottle.skinChemistryScore;
  const fam = classifyBottleDnaFamily(bottle);
  if (fam === 'green_fig_herbal') return 9.4;
  if (fam === 'citrus_ginger_tea') return 8.9;
  if (fam === 'woody_leather_oud') return 8.7;
  if (fam === 'amber_vanilla_gourmand') return 8.1;
  return 7.6;
}

export function getConcentrationMultiplier(concentration: string): number {
  const lower = concentration.toLowerCase();
  if (lower.includes('oil') || lower.includes('olie')) return 1.35;
  if (lower.includes('extrait') || lower.includes('elixir') || lower.includes('parfum')) return 1.25;
  if (lower.includes('edt')) return 0.85;
  return 1.0;
}

export interface RoyalNichePreset {
  id: string;
  house: string;
  subtitle: string;
  description: string;
  anchorId: string;
  topLiftId: string;
  anchorSprays: number;
  topLiftSprays: number;
  accent: string;
}

export const ROYAL_NICHE_PRESETS: RoyalNichePreset[] = [
  {
    id: 'crivelli-friction',
    house: 'Maison Crivelli',
    subtitle: 'Sharp Friction: Green Fig/Fruit vs. Dark Leather/Wood',
    description:
      'High-tension contrast inspired by Oud Maracujá & Cuir Infrarouge: dry leather/wood anchor pierced by vibrant green fig & mint.',
    anchorId: 'afnan-rare-carbon',
    topLiftId: 'jpg-paradise-garden',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#10B981',
  },
  {
    id: 'pdm-greenley',
    house: 'Parfums de Marly (Fresh/Green)',
    subtitle: 'Greenley / Sedley Polished Contrast',
    description:
      'Dry vetiver & ambroxan foundation supporting crisp green kiwi, rosemary & moss lift without syrupy weight.',
    anchorId: 'kl-bois-de-vetiver',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    accent: '#34D399',
  },
  {
    id: 'pdm-althair',
    house: 'Parfums de Marly (Spiced Royal)',
    subtitle: 'Althaïr / Layton Balanced Warmth',
    description:
      'Spiced cinnamon-praline Extrait base ventilated with sparkling citrus-tea Extrait lift so it never becomes cloying.',
    anchorId: 'afnan-historic-sahara',
    topLiftId: 'mykonos-inception',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#F59E0B',
  },
  {
    id: 'creed-airy',
    house: 'Creed',
    subtitle: 'Transparent Citrus, Pineapple, Birch & Vetiver',
    description:
      'Airy, crisp niche architecture with zero heavy gourmand syrup—built for all-day clarity and clean sillage.',
    anchorId: 'kl-bois-de-vetiver',
    topLiftId: 'mykonos-glitch',
    anchorSprays: 2,
    topLiftSprays: 3,
    accent: '#38BDF8',
  },
  {
    id: 'nishane-extrait',
    house: 'Nishane',
    subtitle: 'Extrait Density & Evolving Drydown',
    description:
      'High-concentration spiced/smoky Extrait anchor (max 1–2 sprays) topped with expressive green-fig Extrait lift.',
    anchorId: 'afnan-9pm-elixir',
    topLiftId: 'afnan-rare-reef',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#C084FC',
  },
];

export interface HourlyDecayPoint {
  hour: number;
  topLiftIntensity: number;
  anchorIntensity: number;
  totalProjection: number;
}

export interface AdvancedFusionTelemetry {
  combinedVectors: OlfactoryVectors;
  tensionScore: number;
  skinChemistryMatch: number;
  cloyingRisk: 'LOW' | 'MODERATE' | 'HIGH';
  cloyingMessage: string;
  totalMlAtomized: number;
  estimatedLongevityHours: number;
  sillageRadiusMeters: number;
  hourlyCurve: HourlyDecayPoint[];
}

export function evaluateAdvancedFusionTelemetry(
  anchor: Fragrance,
  topLift: Fragrance,
  allocation: SprayZoneAllocation,
  macerationDaysById: Record<string, number> = {}
): AdvancedFusionTelemetry {
  let totalAnchorSprays = 0;
  let totalTopSprays = 0;
  let upperNeckAnchor = 0;

  for (const zone of SPRAY_ZONES_META) {
    const entry = allocation[zone.id] || { baseSprays: 0, topSprays: 0 };
    totalAnchorSprays += entry.baseSprays;
    totalTopSprays += entry.topSprays;
    if (zone.region === 'UPPER') {
      upperNeckAnchor += entry.baseSprays;
    }
  }

  const effAnchorSprays = Math.max(totalAnchorSprays, 1);
  const effTopSprays = Math.max(totalTopSprays, 1);

  const anchorMacDays = macerationDaysById[anchor.id] ?? anchor.macerationDays ?? 0;
  const topMacDays = macerationDaysById[topLift.id] ?? topLift.macerationDays ?? 0;

  const aMult =
    getConcentrationMultiplier(anchor.concentration) *
    (1 + Math.min(anchorMacDays, 90) / 600);
  const tMult =
    getConcentrationMultiplier(topLift.concentration) *
    (1 + Math.min(topMacDays, 90) / 600);

  const aWeight = effAnchorSprays * aMult;
  const tWeight = effTopSprays * tMult;
  const totalWeight = aWeight + tWeight;

  const anchorVec = getBottleOlfactoryVectors(anchor);
  const topVec = getBottleOlfactoryVectors(topLift);

  const vectorKeys: Array<keyof OlfactoryVectors> = [
    'freshGreen',
    'citrusAquatic',
    'woodyEarthy',
    'spicyResinous',
    'sweetGourmand',
    'leatherSmoky',
  ];

  const combinedVectors = {} as OlfactoryVectors;
  for (const k of vectorKeys) {
    const raw = (anchorVec[k] * aWeight + topVec[k] * tWeight) / totalWeight;
    combinedVectors[k] = Number(Math.min(10, raw * 1.12).toFixed(1));
  }

  const brightAxis = (combinedVectors.freshGreen + combinedVectors.citrusAquatic) / 2;
  const darkAxis =
    (combinedVectors.woodyEarthy +
      combinedVectors.spicyResinous +
      combinedVectors.leatherSmoky) /
    3;
  const balanceFactor = 1 - Math.abs(brightAxis - darkAxis) / 10;
  const magnitudeFactor = (brightAxis + darkAxis) / 20;
  const tensionScore = Math.round(
    Math.min(99, Math.max(18, balanceFactor * magnitudeFactor * 145))
  );

  const sweetLoad = (anchorVec.sweetGourmand * aWeight + topVec.sweetGourmand * tWeight) / 2.2;
  const anchorConcLower = anchor.concentration.toLowerCase();
  const isDenseAnchor =
    anchorConcLower.includes('extrait') || anchorConcLower.includes('elixir');

  let cloyingRisk: AdvancedFusionTelemetry['cloyingRisk'] = 'LOW';
  let cloyingMessage =
    'Optimale lucht & contrast-balans. Frisse/houtige lift houdt de basis ademend.';

  if (sweetLoad > 17 || (isDenseAnchor && totalAnchorSprays >= 3) || upperNeckAnchor >= 2) {
    cloyingRisk = 'HIGH';
    cloyingMessage =
      upperNeckAnchor >= 2
        ? 'Anchor te hoog in UPPER-halszone gesprayd! Verplaats zware basesprays naar Borst/Sleutelbeen.'
        : 'Hoge gourmand-/extrait-dichtheid gedetecteerd. Verlaag Anchor naar 1 spray of verhoog groene/citrus-lift.';
  } else if (sweetLoad > 11.5 || totalAnchorSprays >= 3) {
    cloyingRisk = 'MODERATE';
    cloyingMessage =
      'Rijke avond-dichtheid. Ideaal bij koeler weer (<15°C) of ruime open lucht.';
  }

  const anchorSkin = getBottleSkinScore(anchor);
  const topSkin = getBottleSkinScore(topLift);
  const skinMatchRaw =
    ((anchorSkin * aWeight + topSkin * tWeight) / totalWeight) * 10;
  const skinChemistryMatch = Math.round(Math.min(99, skinMatchRaw));

  const estimatedLongevityHours = Number(
    Math.min(
      15.5,
      6.2 + aMult * 2.8 + tMult * 1.4 + (totalAnchorSprays + totalTopSprays) * 0.25
    ).toFixed(1)
  );
  const sillageRadiusMeters = Number(
    Math.min(3.4, 0.9 + (aWeight * 0.28 + tWeight * 0.34)).toFixed(1)
  );
  const totalMlAtomized = Number(
    ((totalAnchorSprays + totalTopSprays) * 0.1).toFixed(2)
  );

  const hourlyCurve: HourlyDecayPoint[] = Array.from({ length: 15 }, (_, hour) => {
    const topDecay = Math.min(
      100,
      Math.round(92 * tMult * Math.exp(-0.21 * hour) * (0.75 + effTopSprays * 0.12))
    );
    const anchorPeak =
      hour <= 2
        ? 55 + hour * 16
        : Math.round(
            95 * aMult * Math.exp(-0.085 * (hour - 2)) * (0.75 + effAnchorSprays * 0.12)
          );
    const anchorIntensity = Math.min(100, Math.max(8, anchorPeak));
    const totalProjection = Math.min(
      100,
      Math.round(topDecay * 0.48 + anchorIntensity * 0.62)
    );
    return {
      hour,
      topLiftIntensity: Math.max(4, topDecay),
      anchorIntensity,
      totalProjection,
    };
  });

  return {
    combinedVectors,
    tensionScore,
    skinChemistryMatch,
    cloyingRisk,
    cloyingMessage,
    totalMlAtomized,
    estimatedLongevityHours,
    sillageRadiusMeters,
    hourlyCurve,
  };
}

export const TYPESCRIPT_SCHEMA_BLUEPRINT = `// ScentLab Core TypeScript Schema v2.4 (PWA & Tauri Ready)
export type FragranceStatus = 'OWNED' | 'WISHLIST' | 'TESTED_WIN' | 'CATALOG';
export type ConcentrationType = 'EDT' | 'EDP' | 'Extrait' | 'Oil';
export type LayeringRole = 'base_anchor' | 'top_lift' | 'bridge';
export type SprayZoneRegion = 'CORE' | 'UPPER' | 'PULSE';

export interface OlfactoryVectors {
  freshGreen: number;     // 0 - 10
  citrusAquatic: number;  // 0 - 10
  woodyEarthy: number;    // 0 - 10
  spicyResinous: number;  // 0 - 10
  sweetGourmand: number;  // 0 - 10
  leatherSmoky: number;   // 0 - 10
}

export interface Fragrance {
  id: string;
  name: string;
  house: string;
  segment: string;
  status?: FragranceStatus;
  concentration: string;
  layerRole?: LayeringRole;
  inspiredBy?: string;
  priceInfo?: string;
  macerationDays?: number;
  skinChemistryScore?: number; // 1.0 - 10.0 calibrated to user skin
  notes: string[];
  vectors?: OlfactoryVectors;
}

export type SprayZoneId =
  | 'chest'
  | 'collarbone_l'
  | 'collarbone_r'
  | 'neck_l'
  | 'neck_r'
  | 'nape'
  | 'wrist_l'
  | 'wrist_r';

export type SprayZoneAllocation = Record<
  SprayZoneId,
  { baseSprays: number; topSprays: number }
>;

export interface AdvancedFusionTelemetry {
  combinedVectors: OlfactoryVectors;
  tensionScore: number;        // 0 - 100% (Fresh/Green vs Dark/Woody contrast)
  skinChemistryMatch: number;  // 0 - 100%
  cloyingRisk: 'LOW' | 'MODERATE' | 'HIGH';
  cloyingMessage: string;
  totalMlAtomized: number;
  estimatedLongevityHours: number;
  sillageRadiusMeters: number;
  hourlyCurve: Array<{
    hour: number;
    topLiftIntensity: number;
    anchorIntensity: number;
    totalProjection: number;
  }>;
}`;


