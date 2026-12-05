export type TierKey = 'GOED' | 'BETER' | 'BEST' | 'GLOEDNIEUW';

export type DataProvenance =
  | 'excel_matrix'
  | 'scentlab_db'
  | 'merged'
  | 'custom';

export type TemperatureProfile =
  | 'Fris'
  | 'Gebalanceerd'
  | 'Warm'
  | 'Donker'
  | 'Niet opgegeven';

export interface ExcelMatrixPairing {
  tier: TierKey;
  subtitle: string;
  color: 'emerald' | 'cyan' | 'amber' | 'purple';
  partnerId: string;
  sourceText: string;
  reason: string;
}

export type CustomLabelStyle =
  | 'laser_etched'
  | 'vintage_parchment'
  | 'vintage_obsidian'
  | 'vintage_crimson'
  | 'vintage_emerald';

export type CustomBottleShape =
  | 'rectangular_apothecary'
  | 'square_tumbler'
  | 'cylindrical'
  | 'faceted_decanter'
  | 'sculpted_angular';

export type CustomCapFinish =
  | 'matte_black'
  | 'brushed_gold'
  | 'chrome'
  | 'smoked_crystal';

export interface CustomBottleConfig {
  shape: CustomBottleShape;
  glassTint: string;
  liquidTint: string;
  capFinish: CustomCapFinish;
  etchedText?: string;
}

export type SensoryTextureId =
  | 'silk'
  | 'wood'
  | 'glass'
  | 'velvet'
  | 'leather'
  | 'amber_resin';

export interface SensoryMoodboardTag {
  colors: [string, string, string];
  texture: SensoryTextureId;
  vibeLabel?: string;
  updatedAt: string;
}

export type FragranceStatus = 'OWNED' | 'TESTED_WIN' | 'WISHLIST' | 'CATALOG';

export interface OlfactoryVectors {
  freshGreen: number;
  citrusAquatic: number;
  woodyEarthy: number;
  spicyResinous: number;
  sweetGourmand: number;
  leatherSmoky: number;
}

export type SprayZoneRegion = 'CORE' | 'UPPER' | 'PULSE';

export type SprayZoneId =
  | 'chest'
  | 'collarbone_l'
  | 'collarbone_r'
  | 'neck_l'
  | 'neck_r'
  | 'nape'
  | 'wrist_l'
  | 'wrist_r';

export interface ZoneSprayCount {
  baseSprays: number;
  topSprays: number;
}

export type SprayZoneAllocation = Record<SprayZoneId, ZoneSprayCount>;

export type SkinType = 'dry' | 'balanced' | 'oily';

export type DnaFamilyKey =
  | 'green_fig_herbal'
  | 'citrus_ginger_tea'
  | 'amber_vanilla_gourmand'
  | 'woody_leather_oud'
  | 'aquatic_edt';

export interface SkinChemistryProfile {
  skinType: SkinType;
  hydrationScore: number; // 1-10
  familyRetention: Record<DnaFamilyKey, number>; // 1-10 retention/projection index
  calibrationNotes: string;
  updatedAt: string;
}

export interface Fragrance {
  id: string;
  house: string;
  name: string;
  segment: string;
  concentration: string;
  concWeight: number;
  heaviness: number | null;
  temp: TemperatureProfile;
  liquidFill: number;
  tint: string;
  notes: string[];
  season: string | null;
  owned: boolean;
  status?: FragranceStatus;
  priceInfo?: string;
  skinChemistryScore?: number;
  macerationDays?: number;
  vectors?: OlfactoryVectors;
  provenance: DataProvenance;
  sourceDataMissing: boolean;
  sourceLabel?: string;
  layerRole?: 'base_anchor' | 'top_lift' | 'bridge';
  inspiredBy?: string;
  purchaseDate?: string;
  matrixPairings?: ExcelMatrixPairing[];
  matrixSeason?: string;
  isPartnerOnly?: boolean;
  customLabelStyle?: CustomLabelStyle;
  customBottleConfig?: CustomBottleConfig;
  sensoryMetadata?: SensoryMoodboardTag;
  macerationFirstSprayDate?: string;
  macerationRichness?: number;
}

export interface LayeringGuideRule {
  type: string;
  order: string;
  effect: string;
  spray: string;
}

export interface ConcentrationStandard {
  code: string;
  fullName: string;
  oilRange: string;
  volatility: string;
  projectionNote: string;
  sillageNote: string;
  longevityNote: string;
  skinBehavior: string;
}

export interface OlfactoryAxes {
  known: boolean;
  zoetheid: number | null;
  frisheid: number | null;
  donkerte: number | null;
  warmte: number | null;
  hout: number | null;
  oud: number | null;
  families: string[];
}

export interface OlfactoryRadarAxis {
  key: 'citrus' | 'woody' | 'floral' | 'spicy' | 'sweet' | 'smoky';
  label: string;
  shortLabel: string;
  score: number;
  matchedNotes: string[];
}

export interface OlfactoryRadarProfile {
  known: boolean;
  axes: OlfactoryRadarAxis[];
}

export interface PerformanceAssessment {
  projection: string;
  sillage: string;
  longevity: string;
  intensity: string;
  skinDevelopment: string;
  isKnown: boolean;
}

export interface SprayProtocol {
  first: Fragrance;
  second: Fragrance;
  spraysFirst: string;
  spraysSecond: string;
  placementFirst: string;
  placementSecond: string;
  waitTime: string;
  expectedDevelopment: string;
  matchedGuideRule: LayeringGuideRule | null;
  isExperimentalDisclaimer: string;
  dataBasis: string;
}

export interface LayeringTierResult {
  tier: TierKey;
  subtitle: string;
  color: 'emerald' | 'cyan' | 'amber' | 'purple';
  partner: Fragrance;
  reason: string;
  sourceText?: string;
  recommendationSource: 'excel_matrix' | 'scentlab_engine';
  protocol: SprayProtocol;
}

export interface CombinationAnalysis {
  base: Fragrance;
  partner: Fragrance;
  sharedNotes: string[];
  complementaryNotes: string[];
  families: string[];
  combinedAxes: OlfactoryAxes;
  concentrationRelation: string;
  matchedGuideRule: LayeringGuideRule | null;
  expectedBalance: string;
  intensityLabel: string;
  protocol: SprayProtocol;
  missingDataNotice: string | null;
}

export interface AiLayeringAnalysis {
  model: string;
  generatedAt: string;
  combinatieoverzicht: string;
  geurprofielen: string;
  overeenkomsten: string;
  complementaireEigenschappen: string;
  mogelijkeConflicten: string;
  concentratieanalyse: string;
  verwachtePerformance: string;
  sprayprotocol: string;
  eindbeoordeling: string;
  bronverantwoording: string;
}

export interface ScentHarmonyTierNote {
  tier: TierKey;
  partnerSummary: string;
  harmonyVerdict: string;
  balansPunt: string;
}

export interface ScentHarmonyReview {
  model: string;
  generatedAt: string;
  overallHarmonyTitle: string;
  kwalitatieveReview: string;
  balansAdvies: string;
  projectieEnSillageAdvies: string;
  combinatieReviews: ScentHarmonyTierNote[];
  bronverantwoording: string;
}

export type MoodboardBackdropKey =
  | 'fresh_citrus'
  | 'warm_amber'
  | 'dark_oud_leather'
  | 'woody_green';

export interface MoodboardImpression {
  backdropKey: MoodboardBackdropKey;
  title: string;
  atmosphereSummary: string;
  lightingMood: string;
  materialTextures: string[];
  occasionAndTime: string;
  colorPalette: string[];
  provenanceNote: string;
  source: 'local' | 'ai';
  model?: string;
  generatedAt?: string;
}

export interface ScentJournalEntry {
  id: string;
  fragranceId: string;
  fragranceHouse: string;
  fragranceName: string;
  createdAt: string;
  updatedAt?: string;
  longevityHours: number | null;
  wearContext: string;
  personalNotes: string;
  scentMemory: string;
  layeredWith?: string | null;
}
