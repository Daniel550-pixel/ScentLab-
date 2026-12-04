import { Fragrance } from '../types/fragrance';

export type LayeringRole = 'base_anchor' | 'top_lift';

export type AmbientEnvironmentKey = 'morning' | 'golden' | 'winter_night';

export interface AmbientEnvironmentSpec {
  key: AmbientEnvironmentKey;
  label: string;
  tempHint: string;
  bgGradient: string;
  keyColor: number;
  keyIntensity: number;
  fillColor: number;
  fillIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
}

export const AMBIENT_ENVIRONMENTS: AmbientEnvironmentSpec[] = [
  {
    key: 'morning',
    label: 'Ochtend Daglicht',
    tempHint: '10°C – 18°C · Helder Werklicht',
    bgGradient:
      'radial-gradient(circle at 50% 22%, #13396b 0%, #081c3a 54%, #040e1f 100%)',
    keyColor: 0xf4f8ff,
    keyIntensity: 2.35,
    fillColor: 0xb9d6f4,
    fillIntensity: 1.05,
    rimColor: 0x7dd3fc,
    rimIntensity: 1.4,
    exposure: 1.18,
  },
  {
    key: 'golden',
    label: 'Gouden Uur',
    tempHint: '6°C – 14°C · Schemer & Avond',
    bgGradient:
      'radial-gradient(circle at 50% 24%, #182b4d 0%, #09172e 56%, #050d1c 100%)',
    keyColor: 0xffdfad,
    keyIntensity: 2.45,
    fillColor: 0x8ea9cc,
    fillIntensity: 0.9,
    rimColor: 0xf5b963,
    rimIntensity: 1.7,
    exposure: 1.14,
  },
  {
    key: 'winter_night',
    label: 'Winternacht',
    tempHint: '-2°C – 8°C · Diepe Kou',
    bgGradient:
      'radial-gradient(circle at 50% 22%, #0b2447 0%, #051326 60%, #030a16 100%)',
    keyColor: 0xfff0db,
    keyIntensity: 2.15,
    fillColor: 0x6f8eb8,
    fillIntensity: 0.78,
    rimColor: 0xd4af37,
    rimIntensity: 1.95,
    exposure: 1.08,
  },
];

export function getAmbientEnvironment(
  key: AmbientEnvironmentKey
): AmbientEnvironmentSpec {
  return (
    AMBIENT_ENVIRONMENTS.find((e) => e.key === key) || AMBIENT_ENVIRONMENTS[2]
  );
}

export interface CuratedLayeringProfile {
  id: string;
  role: LayeringRole;
  roleLabel: string;
  subtitle: string;
  defaultSprays: number;
  maxSafeSprays: number;
  longevityLabel: string;
  projectionLabel: string;
  placementCore: string;
  characterHighlight: string;
  isRotationClassic?: boolean;
}

export const BASE_ANCHOR_PROFILES: CuratedLayeringProfile[] = [
  {
    id: 'fa-liquid-brun',
    role: 'base_anchor',
    roleLabel: 'Base Anchor · 01',
    subtitle: 'Bourbon Vanille, Kaneel, Kardemom, Praliné & Guaiachout',
    defaultSprays: 2,
    maxSafeSprays: 4,
    longevityLabel: '11–14 uur',
    projectionLabel: 'Warm & omhullend',
    placementCore: 'Midden-borstbeen en onder de kledinglaag voor gecontroleerde thermische verdamping',
    characterHighlight: 'Romige praliné-vanille die scherpe citrus omzet in luxe desertwarmte',
  },
  {
    id: 'fa-royal-blend-sequoia',
    role: 'base_anchor',
    roleLabel: 'Base Anchor · 02',
    subtitle: 'Boozy Cognac, Framboos, Praliné, Eikenmos & Sandelhout',
    defaultSprays: 1,
    maxSafeSprays: 3,
    longevityLabel: '12–16 uur',
    projectionLabel: 'Zeer dicht Extrait-spoor',
    placementCore: 'Eén gecentreerde spray op het borstbeen; vermijd direct wrijven zodat eikenmos ademt',
    characterHighlight: 'Donker Extrait-fundament met cognac-diepte en framboos-contrast',
  },
  {
    id: 'lattafa-asad-bourbon',
    role: 'base_anchor',
    roleLabel: 'Base Anchor · 03',
    subtitle: 'Gekruide Zoete Amber, Bourbon Vanille & Warm Hout',
    defaultSprays: 2,
    maxSafeSprays: 4,
    longevityLabel: '9–12 uur',
    projectionLabel: 'Kruidig & strak',
    placementCore: 'Onderste hals / sleutelbeen en borst voor gelijkmatige hout-amber projectie',
    characterHighlight: 'Gestructureerde amber-hout ruggengraat die frisse lifts professioneel draagt',
  },
  {
    id: 'lattafa-khamrah-qahwa',
    role: 'base_anchor',
    roleLabel: 'Base Anchor · 04',
    subtitle: 'Gebrande Koffie, Kaneel, Dadels, Tonka & Benzoë',
    defaultSprays: 2,
    maxSafeSprays: 3,
    longevityLabel: '12–14 uur',
    projectionLabel: 'Hoog & intens gourmand',
    placementCore: 'Binnenkant borst of onderste ribben onder een trui of overhemd',
    characterHighlight: 'Bitterzoete Arabica-koffie en hars die top-lifts een dramatische basis geeft',
  },
];

export const TOP_LIFT_PROFILES: CuratedLayeringProfile[] = [
  {
    id: 'alhambra-jean-lowe-azure',
    role: 'top_lift',
    roleLabel: 'Top-Lift · 01',
    subtitle: 'Mandarijn, Bergamot, Scherpe Verse Gember & Ambergris',
    defaultSprays: 3,
    maxSafeSprays: 5,
    longevityLabel: '6–8 uur',
    projectionLabel: 'Helder & sprankelend',
    placementCore: 'Zijkanten van de hals, polsen en schouderlijn voor directe citrus-lift',
    characterHighlight: 'Snijdt als koude mandarijn-gember door zoete harsen zonder te botsen',
  },
  {
    id: 'fa-vulcan-feu',
    role: 'top_lift',
    roleLabel: 'Top-Lift · 02',
    subtitle: 'Sappige Mango, Scherpe Gember, Citrus & Hout-Amber',
    defaultSprays: 3,
    maxSafeSprays: 5,
    longevityLabel: '7–9 uur',
    projectionLabel: 'Sappig & expressief',
    placementCore: 'Hoog op de hals, achter de oren en licht over de buitenkraag',
    characterHighlight: 'Exotische mango-gember vonk die donkere hout- en cognacbases tot leven wekt',
  },
  {
    id: 'arabiyat-marwa',
    role: 'top_lift',
    roleLabel: 'Top-Lift · 03',
    subtitle: 'Zwarte Thee, Gember, Bergamot & Helder Ambroxan',
    defaultSprays: 3,
    maxSafeSprays: 5,
    longevityLabel: '7–9 uur',
    projectionLabel: 'Aromatisch & luchtig',
    placementCore: 'Halszijden en bovenkleding (jasje of kraag) voor langdurige thee-diffusie',
    characterHighlight: 'Droge zwarte thee & ambroxan geven direct architecturale ruimte aan zware bases',
  },
];

export const ROTATION_CLASSICS_PROFILES: CuratedLayeringProfile[] = [
  {
    id: 'boss-limited',
    role: 'base_anchor',
    roleLabel: 'Rotation Classic · B1',
    subtitle: 'Appel, Kaneel, Sandelhout, Vanille & Hout',
    defaultSprays: 2,
    maxSafeSprays: 4,
    longevityLabel: '6–8 uur',
    projectionLabel: 'Gepolijst & toegankelijk',
    placementCore: 'Borstbeen en onderkraag voor een bekende, warme designer-basis onder scherpe lifts',
    characterHighlight: 'Europese appel-kaneelklassieker als lichtere dagelijkse vervanger van zware extraits',
    isRotationClassic: true,
  },
  {
    id: 'larive-heroic',
    role: 'base_anchor',
    roleLabel: 'Rotation Classic · B2',
    subtitle: 'Kastanje, Vanille, Kardemom, Roze Peper & Amber',
    defaultSprays: 2,
    maxSafeSprays: 4,
    longevityLabel: '6–8 uur',
    projectionLabel: 'Gekruid & warm',
    placementCore: 'Borst en sleutelbeen voor zachte kastanje-vanille ondersteuning',
    characterHighlight: 'Luchtigere kastanje-amber basis voor tussenseizoen en dagelijks gebruik',
    isRotationClassic: true,
  },
  {
    id: 'coach-green',
    role: 'top_lift',
    roleLabel: 'Rotation Classic · T1',
    subtitle: 'Kiwi, Bergamot, Rozemarijn, Cederhout & Eikenmos',
    defaultSprays: 3,
    maxSafeSprays: 5,
    longevityLabel: '4–6 uur',
    projectionLabel: 'Groen & knisperend fris',
    placementCore: 'Halszijden, nek en bovenkleding voor directe groene kiwi-berga-lift',
    characterHighlight: 'Snelle groene verfrisser om zware Midden-Oosterse bases kantoor-geschikt te maken',
    isRotationClassic: true,
  },
  {
    id: 'larive-extreme',
    role: 'top_lift',
    roleLabel: 'Rotation Classic · T2',
    subtitle: 'Bergamot, Peper, Ambroxan, Lavendel & Cederhout',
    defaultSprays: 3,
    maxSafeSprays: 5,
    longevityLabel: '5–7 uur',
    projectionLabel: 'Mineraal & rechtlijnig',
    placementCore: 'Hals en schouderzone voor strakke bergamot-ambroxan projectie',
    characterHighlight: 'Klassieke ambroxan-peper lift die moeiteloos aansluit op vanille- en koffiebases',
    isRotationClassic: true,
  },
];

export const ALL_LAYERING_PROFILES: CuratedLayeringProfile[] = [
  ...BASE_ANCHOR_PROFILES,
  ...TOP_LIFT_PROFILES,
  ...ROTATION_CLASSICS_PROFILES,
];

export interface ResolvedLayeringPair {
  baseFragrance: Fragrance;
  topFragrance: Fragrance;
  baseProfile: CuratedLayeringProfile;
  topProfile: CuratedLayeringProfile;
}

export interface TemporalPhaseEvaluation {
  timeHours: number;
  baseIntensityPct: number;
  topIntensityPct: number;
  fusionSynergyPct: number;
  contrastBalancePct: number;
  sillageRadiusMeters: number;
  sillageLabel: string;
  lightingWarmth: number;
  phaseTitle: string;
  phaseDescription: string;
  placementBase: string;
  placementTop: string;
  dosageWarning: string | null;
  openingNotes: string[];
  bridgeNotes: string[];
  drydownNotes: string[];
  contrastInsight: string;
  occasions: Array<{
    name: string;
    fitScore: string;
    active: boolean;
  }>;
  weatherRange: string;
  environmentVerdict: string;
}

export function evaluateBaseTopLiftSynergy(
  base: Fragrance,
  top: Fragrance,
  baseProfile: CuratedLayeringProfile,
  topProfile: CuratedLayeringProfile,
  baseSprays: number,
  topSprays: number,
  timeHours: number,
  environment: AmbientEnvironmentKey
): TemporalPhaseEvaluation {
  const clampedHours = Math.max(0, Math.min(12, timeHours));
  const ratioBoostBase = (baseSprays - 2) * 7;
  const ratioBoostTop = (topSprays - 3) * 7;
  const isExtrait = base.concentration.toLowerCase().includes('extrait');
  const baseWeightFactor = base.heaviness !== null ? base.heaviness / 9 : 0.85;
  const topFreshnessFactor =
    top.temp === 'Fris' ? 1.0 : top.temp === 'Gebalanceerd' ? 0.9 : 0.82;

  // 4D temporal curves (0h Opening -> 2h Heart -> 6h Warm Dry-Down -> 10h+ Skin Persistence)
  const rawTopCurve =
    clampedHours <= 1.5
      ? 96 - clampedHours * 7
      : clampedHours <= 5.5
      ? 85.5 - (clampedHours - 1.5) * 12.5
      : Math.max(12, 35.5 - (clampedHours - 5.5) * 3.6);

  const rawBaseCurve =
    clampedHours <= 2.0
      ? 46 + clampedHours * 20
      : clampedHours <= 6.5
      ? (86 + (isExtrait ? 9 : 4)) * Math.min(1.06, baseWeightFactor + 0.14) -
        (clampedHours - 2.0) * 1.4
      : Math.max(
          26,
          (isExtrait ? 89 : 79) * Math.min(1.04, baseWeightFactor + 0.12) -
            (clampedHours - 6.5) * 7.4
        );

  const topIntensityPct = Math.round(
    Math.max(10, Math.min(100, (rawTopCurve + ratioBoostTop) * topFreshnessFactor))
  );
  const baseIntensityPct = Math.round(
    Math.max(22, Math.min(100, rawBaseCurve + ratioBoostBase))
  );
  const fusionSynergyPct = Math.round(
    Math.min(100, (Math.min(topIntensityPct, baseIntensityPct) / 82) * 100)
  );

  // Contrast / Balance Meter: 100% when fresh Top-Lift and warm Base Anchor are in dynamic equilibrium
  const intensityDelta = Math.abs(topIntensityPct - baseIntensityPct);
  const tempContrastBonus =
    (base.temp === 'Warm' || base.temp === 'Donker') && top.temp === 'Fris' ? 10 : 0;
  const contrastBalancePct = Math.round(
    Math.max(25, Math.min(100, 92 - intensityDelta * 0.65 + tempContrastBonus))
  );

  // Modeled Projection / Sillage Radius in meters (0.4m close skin -> 2.5m bold opening)
  const envPush =
    environment === 'winter_night' ? 0.92 : environment === 'golden' ? 1.0 : 1.08;
  const sprayEnergy = 0.78 + (baseSprays + topSprays) * 0.055;
  const weightedIntensity = (topIntensityPct * 0.48 + baseIntensityPct * 0.52) / 100;
  const sillageRadiusMeters = Number(
    Math.max(0.4, Math.min(2.6, weightedIntensity * 2.15 * sprayEnergy * envPush)).toFixed(2)
  );

  const sillageLabel =
    sillageRadiusMeters >= 2.0
      ? 'Brede Kamersillage'
      : sillageRadiusMeters >= 1.35
      ? 'Duidelijke Aura'
      : sillageRadiusMeters >= 0.85
      ? 'Persoonlijke Bubble'
      : 'Intiem Huidspoor';

  // Ambient Stage Lighting Warmth (0.0 cool opening -> 1.0 warm golden dry-down)
  const lightingWarmth = Number(
    Math.max(
      0,
      Math.min(
        1,
        (clampedHours / 12) * 0.65 +
          (baseIntensityPct / (baseIntensityPct + topIntensityPct)) * 0.35
      )
    ).toFixed(2)
  );

  let phaseTitle = '0u · Opening Spray — Top-Lift Ontlading';
  let phaseDescription = `${top.name} breekt de dichte kern direct open met ${top.notes
    .slice(0, 2)
    .join(' en ')}, terwijl ${base.name} thermisch begint op te warmen op de huid.`;

  if (clampedHours >= 1.5 && clampedHours < 4.5) {
    phaseTitle = '2u · Heart Emergence — Gekruiste Hartfusie';
    phaseDescription = `De scherpe lift (${top.notes[1] || top.notes[0]}) verweeft zich met het hart van ${base.name} (${base.notes
      .slice(0, 2)
      .join(' & ')}), waardoor een gelaagde, driedimensionale sillage ontstaat.`;
  } else if (clampedHours >= 4.5 && clampedHours < 9.5) {
    phaseTitle = '6u · Warm Dry-Down — Resineus Fundament';
    phaseDescription = `${base.name} draagt nu het silhouet met ${base.notes
      .slice(-2)
      .join(' en ')}, ondersteund door een subtiel helder mineraalspoor van ${
      top.notes[top.notes.length - 1]
    }.`;
  } else if (clampedHours >= 9.5) {
    phaseTitle = '10u+ · Skin & Base Persistence — Diepe Restwarmte';
    phaseDescription = `Alleen het diepste anker van ${base.name} blijft nabij de huid aanwezig; de frisheid werkt nu uitsluitend als schone drager onder de warme basis.`;
  }

  const dosageWarning =
    isExtrait && baseSprays >= 3
      ? `${base.name} is een krachtig Extrait: bij ${baseSprays} basis-sprays kan de top-lift na 90 minuten worden overstemd. Aanbevolen: 1–2 basis-sprays.`
      : baseSprays > topSprays + 1
      ? 'Basis-gewicht overheerst in de verhouding; verhoog de Top-Lift met 1 spray voor scherp contrast.'
      : null;

  const placementBase = `${baseSprays}× op lagere zones: ${baseProfile.placementCore}.`;
  const placementTop = `${topSprays}× op hogere luchtstromen: ${topProfile.placementCore}.`;

  // Dynamic contrast narrative tailored to pair DNA
  let contrastInsight = `${top.name} (${top.notes.slice(0, 2).join(', ')}) snijdt zuiver door de rijke warmte van ${base.name} (${base.notes.slice(0, 2).join(', ')}).`;
  if (base.id.includes('khamrah-qahwa') && top.id.includes('azure')) {
    contrastInsight =
      'Sprankelende mandarijn en scherpe gember breken de donkere gebrande koffie en dadels open, waardoor Qahwa lichtvoetiger en langer draagbaar wordt.';
  } else if (base.id.includes('khamrah-qahwa') && top.id.includes('marwa')) {
    contrastInsight =
      'Zwarte thee en droog ambroxan geven de zoete kaneel-koffie van Qahwa een verfijnd, bijna niche-achtig aromatisch silhouet.';
  } else if (base.id.includes('royal-blend-sequoia') && top.id.includes('vulcan')) {
    contrastInsight =
      'Sappige mango en gember versterken het fruitige framboos-akkoord in Royal Blend Séquoia terwijl ze de cognac-eikenmos basis optillen.';
  } else if (base.id.includes('liquid-brun') && top.id.includes('marwa')) {
    contrastInsight =
      'Droge thee en bergamot geven de romige bourbon vanille en praliné van Liquid Brun lucht, ideaal voor langdurig werk tot diner.';
  } else if (base.id.includes('asad-bourbon') && top.id.includes('azure')) {
    contrastInsight =
      'Koude mandarijn en zoute ambergris houden de gekruide bourbon-amber van Asad scherp, schoon en modern in elke ruimte.';
  } else if (top.id === 'coach-green') {
    contrastInsight =
      'Knisperende groene kiwi en rozemarijn uit Coach Green voegen een ontspannen overdag-frisheid toe bovenop de warme basis.';
  } else if (top.id === 'larive-extreme') {
    contrastInsight =
      'Rechtlijnige bergamot en ambroxan uit Extreme Story creëren een directe moderne spanning met kruidige en zoete ankers.';
  } else if (base.id === 'boss-limited') {
    contrastInsight =
      'De bekende appel-kaneel-sandelhout warmte van Boss Bottled Limited vormt een toegankelijk fundament voor citrus- en gember-lifts.';
  }

  // Occasion & weather scoring
  const ratioIsLight = topSprays > baseSprays || Boolean(baseProfile.isRotationClassic);
  const daytimeFit =
    environment === 'morning' || (ratioIsLight && !isExtrait)
      ? 'Hoog · Ideaal met meer Top-Lift'
      : 'Gematigd · Beperk basis tot 1 spray';
  const eveningFit = 'Zeer Hoog · Optimale projectie';
  const winterFit =
    isExtrait || baseSprays >= 2
      ? 'Uitmuntend · Maximale thermische lift'
      : 'Goed · Voeg 1 extra basis-spray toe';

  const occasions = [
    {
      name: 'Overdag & Kantoor',
      fitScore: daytimeFit,
      active: environment === 'morning' || ratioIsLight,
    },
    {
      name: 'Avond & Diner',
      fitScore: eveningFit,
      active: environment === 'golden' || baseSprays >= 2,
    },
    {
      name: 'Diepe Winterkou',
      fitScore: winterFit,
      active: environment === 'winter_night' || (base.heaviness !== null && base.heaviness >= 9),
    },
  ];

  const weatherRange =
    environment === 'winter_night'
      ? '-4°C tot 10°C · Hoge koude-stabiliteit (Base Anchor gloeit optimaal)'
      : environment === 'golden'
      ? '6°C tot 16°C · Avondlucht met gebalanceerde sillage'
      : '10°C tot 21°C · Lichte bries (houd basis op max. 1–2 sprays)';

  const environmentVerdict =
    environment === 'morning'
      ? `Daglichtmodus benadrukt ${top.name} voor een heldere, schone kantooropening.`
      : environment === 'golden'
      ? `Gouden Uur brengt gebalanceerde 50/50 spanning tussen ${top.name} en ${base.name}.`
      : `Winternacht laat de ${base.concentration}-basis van ${base.name} krachtig domineren.`;

  return {
    timeHours: clampedHours,
    baseIntensityPct,
    topIntensityPct,
    fusionSynergyPct,
    contrastBalancePct,
    sillageRadiusMeters,
    sillageLabel,
    lightingWarmth,
    phaseTitle,
    phaseDescription,
    placementBase,
    placementTop,
    dosageWarning,
    openingNotes: top.notes.slice(0, 3),
    bridgeNotes: [
      top.notes[1] || top.notes[0],
      base.notes[1] || base.notes[0],
      top.notes[top.notes.length - 1],
    ].filter(Boolean),
    drydownNotes: base.notes.slice(-3),
    contrastInsight,
    occasions,
    weatherRange,
    environmentVerdict,
  };
}
