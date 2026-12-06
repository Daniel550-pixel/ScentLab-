export type FragranceStatus = 'OWNED' | 'WISHLIST';
export type ConcentrationType = 'EDT' | 'EDP' | 'Extrait' | 'Oil';
export type LayeringRole = 'ANCHOR' | 'TOP_LIFT' | 'BRIDGE';
export type BottleShape = 'tall-modern' | 'faceted-royal' | 'flask-elixir' | 'architectural';
export type CapFinish = 'silver' | 'gold' | 'obsidian' | 'copper' | 'matte-white';

export interface OlfactoryVectors {
  freshGreen: number;
  citrusAquatic: number;
  woodyEarthy: number;
  spicyResinous: number;
  sweetGourmand: number;
  leatherSmoky: number;
}

export interface FragranceEntity {
  id: string;
  name: string;
  house: string;
  line: string;
  inUserCollection: boolean;
  concentration: ConcentrationType;
  role: LayeringRole;
  inspiredBy: string;
  priceTag?: string;
  macerationDays: number;
  macerationTargetDays: number;
  skinChemistryScore: number;
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  vectors: OlfactoryVectors;
  bottleStyle: {
    liquidColor: string;
    glassTint: string;
    capFinish: CapFinish;
    shape: BottleShape;
  };
}

export interface LayeringPreset {
  id: string;
  title: string;
  nicheTarget: string;
  anchorId: string;
  topLiftId: string;
  anchorSprays: number;
  topLiftSprays: number;
  projectionScore: number;
  longevityLabel: string;
  sillageProfile: string;
  notes: string;
}

export interface NicheHouseProfile {
  id: string;
  house: string;
  dnaSignature: string;
  sampleRecipeId: string;
  sampleRecipeLabel: string;
  extraitRecipeId: string;
  extraitRecipeLabel: string;
  contrastRule: string;
}

export interface SprayZoneState {
  zoneId: string;
  label: string;
  region: 'CORE' | 'UPPER' | 'PULSE';
  x: number;
  y: number;
  anchorSprays: number;
  topLiftSprays: number;
}

export interface HourlyCurvePoint {
  hour: number;
  topLiftIntensity: number;
  anchorIntensity: number;
  totalProjection: number;
}

export interface TelemetryResult {
  combinedVectors: OlfactoryVectors;
  tensionScore: number;
  skinChemistryMatch: number;
  cloyingRisk: 'LOW' | 'MODERATE' | 'HIGH';
  cloyingMessage: string;
  projectionScore: number;
  totalMlAtomized: number;
  estimatedLongevityHours: number;
  sillageRadiusMeters: number;
  hourlyCurve: HourlyCurvePoint[];
}

export const TYPESCRIPT_BLUEPRINT = `// ScentLab Core TypeScript Schema v4.0 — Editorial Studio & Layering Engine
export type FragranceStatus = 'OWNED' | 'WISHLIST';
export type ConcentrationType = 'EDT' | 'EDP' | 'Extrait' | 'Oil';
export type LayeringRole = 'ANCHOR' | 'TOP_LIFT' | 'BRIDGE';
export type BottleShape = 'tall-modern' | 'faceted-royal' | 'flask-elixir' | 'architectural';

export interface OlfactoryVectors {
  freshGreen: number;     // 0 - 10
  citrusAquatic: number;  // 0 - 10
  woodyEarthy: number;    // 0 - 10
  spicyResinous: number;  // 0 - 10
  sweetGourmand: number;  // 0 - 10
  leatherSmoky: number;   // 0 - 10
}

export interface FragranceEntity {
  id: string;
  name: string;
  house: string;
  line: string;
  inUserCollection: boolean;
  concentration: ConcentrationType;
  role: LayeringRole;
  inspiredBy: string;
  priceTag?: string;
  macerationDays: number;
  macerationTargetDays: number;
  skinChemistryScore: number; // 1.0 - 10.0 baseline index
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  vectors: OlfactoryVectors;
  bottleStyle: {
    liquidColor: string;
    glassTint: string;
    capFinish: 'silver' | 'gold' | 'obsidian' | 'copper' | 'matte-white';
    shape: BottleShape;
  };
}

export interface LayeringPreset {
  id: string;
  title: string;
  nicheTarget: string;
  anchorId: string;
  topLiftId: string;
  anchorSprays: number;
  topLiftSprays: number;
  projectionScore: number;
  longevityLabel: string;
  sillageProfile: string;
  notes: string;
}`;

export const INITIAL_FRAGRANCES: FragranceEntity[] = [
  {
    id: 'afnan-9pm',
    name: '9 PM',
    house: 'Afnan',
    line: '9 Series',
    inUserCollection: false,
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Sweet Apple, Lavender & Vanilla-Tonka Base',
    priceTag: 'Global Catalog',
    macerationDays: 95,
    macerationTargetDays: 90,
    skinChemistryScore: 8.4,
    notes: {
      top: ['Sweet Apple', 'Wild Lavender', 'Cinnamon', 'Bergamot'],
      heart: ['Orange Blossom', 'Lily-of-the-Valley'],
      base: ['Madagascar Vanilla', 'Tonka Bean', 'Amber', 'Patchouli'],
    },
    vectors: { freshGreen: 2.0, citrusAquatic: 3.0, woodyEarthy: 3.8, spicyResinous: 6.8, sweetGourmand: 9.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#0F172A', capFinish: 'silver', shape: 'tall-modern' },
  },
  {
    id: 'boss-bottled-unlimited',
    name: 'Boss Bottled Unlimited',
    house: 'Hugo Boss',
    line: 'Boss Bottled',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Iced Mint, Violet Leaf & Juicy Pineapple Lift',
    priceTag: 'Global Catalog',
    macerationDays: 180,
    macerationTargetDays: 60,
    skinChemistryScore: 8.8,
    notes: {
      top: ['Iced Mint', 'Violet Leaf', 'Grapefruit'],
      heart: ['Juicy Pineapple', 'Cinnamon', 'Rose'],
      base: ['Sandalwood', 'White Musk', 'Labdanum'],
    },
    vectors: { freshGreen: 8.4, citrusAquatic: 7.6, woodyEarthy: 5.8, spicyResinous: 3.6, sweetGourmand: 4.2, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#E2E8F0', glassTint: '#CBD5E1', capFinish: 'matte-white', shape: 'tall-modern' },
  },
  {
    id: 'coach-green',
    name: 'Coach Green',
    house: 'Coach',
    line: 'Men',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Green Kiwi, Rosemary & Crystal Moss',
    priceTag: 'Global Catalog',
    macerationDays: 140,
    macerationTargetDays: 60,
    skinChemistryScore: 9.4,
    notes: {
      top: ['Green Kiwi', 'Bergamot'],
      heart: ['Rosemary', 'Geranium'],
      base: ['Cedarwood', 'Crystal Moss'],
    },
    vectors: { freshGreen: 9.3, citrusAquatic: 6.8, woodyEarthy: 6.6, spicyResinous: 3.0, sweetGourmand: 2.2, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#34D399', glassTint: '#065F46', capFinish: 'silver', shape: 'tall-modern' },
  },
  {
    id: 'la-rive-heroic-man',
    name: 'Heroic Man',
    house: 'La Rive',
    line: 'Warm Spicy',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'ANCHOR',
    inspiredBy: 'Cardamom, Chestnut & Warm Vanilla Spice',
    priceTag: 'Global Catalog',
    macerationDays: 150,
    macerationTargetDays: 60,
    skinChemistryScore: 8.2,
    notes: {
      top: ['Cardamom', 'Pink Pepper', 'Violet Leaf'],
      heart: ['Sage', 'Cinnamon', 'Chestnut'],
      base: ['Vanilla', 'Amber', 'Tonka Bean', 'Guaiac Wood'],
    },
    vectors: { freshGreen: 2.2, citrusAquatic: 1.5, woodyEarthy: 4.8, spicyResinous: 7.8, sweetGourmand: 8.4, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'obsidian', shape: 'tall-modern' },
  },
  {
    id: 'la-rive-extreme-story',
    name: 'Extreme Story',
    house: 'La Rive',
    line: 'Modern Aromatic',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'BRIDGE',
    inspiredBy: 'Bergamot, Elemi & Dry Ambroxan Woods',
    priceTag: 'Global Catalog',
    macerationDays: 165,
    macerationTargetDays: 60,
    skinChemistryScore: 8.4,
    notes: {
      top: ['Bergamot', 'Elemi'],
      heart: ['Cardamom', 'Violet Leaf', 'Geranium'],
      base: ['Ambroxan', 'Amber', 'Vetiver', 'Leather'],
    },
    vectors: { freshGreen: 5.2, citrusAquatic: 6.2, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 2.4, leatherSmoky: 4.6 },
    bottleStyle: { liquidColor: '#60A5FA', glassTint: '#1E3A8A', capFinish: 'obsidian', shape: 'tall-modern' },
  },
  {
    id: 'la-rive-aqua',
    name: 'Aqua',
    house: 'La Rive',
    line: 'Classic Marine',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Marine Citrus, Aromatic Herbs & Clean Woods',
    priceTag: 'Global Catalog',
    macerationDays: 190,
    macerationTargetDays: 45,
    skinChemistryScore: 8.5,
    notes: {
      top: ['Aquatic Sea Notes', 'Bergamot', 'Lemon'],
      heart: ['Rosemary', 'Aromatic Herbs', 'Jasmine'],
      base: ['Clean Woods', 'White Musk', 'Oakmoss'],
    },
    vectors: { freshGreen: 6.4, citrusAquatic: 9.4, woodyEarthy: 4.6, spicyResinous: 2.0, sweetGourmand: 1.2, leatherSmoky: 0.5 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'tall-modern' },
  },
  {
    id: 'jpg-paradise-garden',
    name: 'Le Beau Paradise Garden',
    house: 'Jean Paul Gaultier',
    line: 'Le Beau',
    inUserCollection: false,
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Green Fig, Mint, Ginger & Sandalwood',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 9.8,
    notes: {
      top: ['Green Watery Notes', 'Mint', 'Ginger', 'Aquatic Accord'],
      heart: ['Green Fig', 'Coconut', 'Salt'],
      base: ['Sandalwood', 'Tonka Bean'],
    },
    vectors: { freshGreen: 9.6, citrusAquatic: 7.4, woodyEarthy: 6.2, spicyResinous: 3.5, sweetGourmand: 5.4, leatherSmoky: 1.0 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'flask-elixir' },
  },
  {
    id: 'jpg-le-male-elixir',
    name: 'Le Male Elixir',
    house: 'Jean Paul Gaultier',
    line: 'Le Male',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Lavender, Honey, Tobacco & Tonka Extrait',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 7.6,
    notes: {
      top: ['Lavender', 'Mint'],
      heart: ['Vanilla', 'Benzoin'],
      base: ['Honey', 'Tonka Bean', 'Tobacco'],
    },
    vectors: { freshGreen: 2.5, citrusAquatic: 1.0, woodyEarthy: 4.2, spicyResinous: 7.2, sweetGourmand: 9.6, leatherSmoky: 4.5 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'gold', shape: 'flask-elixir' },
  },
  {
    id: 'theom-royal-affair',
    name: 'Royal Affair',
    house: 'House of Thêom',
    line: 'Royal Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Spiced Caramel, Warm Resins & Amber Woods',
    priceTag: 'Global Catalog',
    macerationDays: 20,
    macerationTargetDays: 45,
    skinChemistryScore: 8.3,
    notes: {
      top: ['Cinnamon', 'Spiced Bergamot'],
      heart: ['Caramel', 'Warm Resins'],
      base: ['Vanilla', 'Amber', 'Sandalwood'],
    },
    vectors: { freshGreen: 1.2, citrusAquatic: 1.5, woodyEarthy: 5.8, spicyResinous: 8.4, sweetGourmand: 8.8, leatherSmoky: 2.2 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#451A03', capFinish: 'gold', shape: 'faceted-royal' },
  },
  {
    id: 'theom-heavens-reserve',
    name: "Heaven's Reserve",
    house: 'House of Thêom',
    line: 'Reserve Gold',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Cognac, Praline, Oakwood & Tonka',
    priceTag: 'Global Catalog',
    macerationDays: 25,
    macerationTargetDays: 45,
    skinChemistryScore: 8.1,
    notes: {
      top: ['Cognac', 'Cinnamon Bark'],
      heart: ['Hazelnut Praline', 'Oakwood', 'Tonka Bean'],
      base: ['Madagascar Vanilla', 'Sandalwood'],
    },
    vectors: { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 6.2, spicyResinous: 8.6, sweetGourmand: 9.4, leatherSmoky: 2.8 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'gold', shape: 'faceted-royal' },
  },
  {
    id: 'lattafa-khamrah',
    name: 'Khamrah',
    house: 'Lattafa',
    line: 'Luxury Arabic',
    inUserCollection: false,
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Cinnamon, Nutmeg, Dates, Praline & Myrrh',
    priceTag: 'Global Catalog',
    macerationDays: 45,
    macerationTargetDays: 60,
    skinChemistryScore: 8.2,
    notes: {
      top: ['Cinnamon', 'Nutmeg', 'Bergamot'],
      heart: ['Dates', 'Praline', 'Tuberose'],
      base: ['Vanilla', 'Tonka Bean', 'Amberwood', 'Myrrh'],
    },
    vectors: { freshGreen: 0.5, citrusAquatic: 1.2, woodyEarthy: 5.5, spicyResinous: 8.8, sweetGourmand: 9.7, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#78350F', capFinish: 'gold', shape: 'architectural' },
  },
  {
    id: 'afnan-rare-reef',
    name: 'Rare Reef',
    house: 'Afnan',
    line: 'Rare Extrait',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Blackcurrant, Citron, Mint & Green Fig',
    priceTag: 'Global Catalog',
    macerationDays: 35,
    macerationTargetDays: 45,
    skinChemistryScore: 9.6,
    notes: {
      top: ['Blackcurrant', 'Orange', 'Citron', 'Mint', 'Grapefruit'],
      heart: ['Apricot', 'Basil', 'Rose', 'Violet Leaf'],
      base: ['Green Fig', 'Dates', 'Ambrette', 'Amberwood'],
    },
    vectors: { freshGreen: 9.4, citrusAquatic: 8.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 5.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#0284C7', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' },
  },
  {
    id: 'afnan-historic-sahara',
    name: 'Historic Sahara',
    house: 'Afnan',
    line: 'Historic Extrait',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Cardamom, Bourbon Vanilla, Praline & Woods',
    priceTag: 'Global Catalog',
    macerationDays: 40,
    macerationTargetDays: 60,
    skinChemistryScore: 8.7,
    notes: {
      top: ['Bergamot', 'Cinnamon', 'Cardamom'],
      heart: ['Elemi', 'Bourbon Vanilla', 'Sugar'],
      base: ['Almond', 'Tonka Bean', 'Praline', 'Ambroxan', 'Woods'],
    },
    vectors: { freshGreen: 1.5, citrusAquatic: 2.2, woodyEarthy: 6.4, spicyResinous: 8.6, sweetGourmand: 8.9, leatherSmoky: 2.2 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#7C2D12', capFinish: 'copper', shape: 'architectural' },
  },
  {
    id: 'afnan-stardust',
    name: 'Stardust',
    house: 'Afnan',
    line: 'Extrait',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'BRIDGE',
    inspiredBy: 'Aldehydes, Citrus, Cognac, Caramel & Oak',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 60,
    skinChemistryScore: 8.8,
    notes: {
      top: ['Bergamot', 'Mandarin', 'Grapefruit', 'Aldehydes'],
      heart: ['Caramel', 'Cinnamon', 'Cognac'],
      base: ['Sandalwood', 'Amber', 'Myrrh', 'Tonka Bean', 'Oak'],
    },
    vectors: { freshGreen: 3.2, citrusAquatic: 7.6, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 7.8, leatherSmoky: 2.5 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#92400E', capFinish: 'silver', shape: 'tall-modern' },
  },
  {
    id: 'afnan-rare-carbon',
    name: 'Rare Carbon',
    house: 'Afnan',
    line: 'Rare',
    inUserCollection: false,
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Supple Leather, Violet Leaf, Cedar & Sandalwood',
    priceTag: 'Global Catalog',
    macerationDays: 50,
    macerationTargetDays: 60,
    skinChemistryScore: 9.0,
    notes: {
      top: ['Leather', 'Violet Leaf', 'Cinnamon Bark', 'Nutmeg'],
      heart: ['Rose', 'Violet', 'Cedarwood', 'Oud'],
      base: ['Vetiver', 'Sandalwood', 'Amber'],
    },
    vectors: { freshGreen: 4.5, citrusAquatic: 1.2, woodyEarthy: 8.4, spicyResinous: 6.2, sweetGourmand: 1.8, leatherSmoky: 9.4 },
    bottleStyle: { liquidColor: '#94A3B8', glassTint: '#1E293B', capFinish: 'silver', shape: 'architectural' },
  },
  {
    id: 'afnan-9pm-elixir',
    name: '9 PM Elixir',
    house: 'Afnan',
    line: '9 Series Extrait',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Cardamom, Leather, Labdanum & Patchouli',
    priceTag: 'Global Catalog',
    macerationDays: 35,
    macerationTargetDays: 60,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Nutmeg', 'Cardamom', 'Elemi'],
      heart: ['Leather', 'Lavandin'],
      base: ['Labdanum', 'Cistus', 'Patchouli', 'Vanilla'],
    },
    vectors: { freshGreen: 1.8, citrusAquatic: 1.4, woodyEarthy: 7.2, spicyResinous: 8.8, sweetGourmand: 6.8, leatherSmoky: 7.6 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#291509', capFinish: 'obsidian', shape: 'tall-modern' },
  },
  {
    id: 'mykonos-inception',
    name: 'Inception',
    house: 'Mykonos',
    line: 'Extrait Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Citron, Ginger, Neroli & Black Tea Ambroxan',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 9.5,
    notes: {
      top: ['Citron', 'Calabrian Bergamot', 'Sicilian Orange'],
      heart: ['Nigerian Ginger', 'Tunisian Neroli', 'Ceylon Cinnamon'],
      base: ['Chinese Black Tea', 'Ambroxan', 'Guaiac Wood'],
    },
    vectors: { freshGreen: 7.8, citrusAquatic: 9.4, woodyEarthy: 6.2, spicyResinous: 4.8, sweetGourmand: 2.4, leatherSmoky: 1.8 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' },
  },
  {
    id: 'mykonos-sorrento',
    name: 'Sorrento',
    house: 'Mykonos',
    line: 'Extrait Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Grapefruit, Ginger, Herbs & Clean Musk',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 9.3,
    notes: {
      top: ['Grapefruit', 'Bergamot', 'Jasmine'],
      heart: ['Ginger', 'Herbal Notes', 'Powdery Accord'],
      base: ['Musk', 'Cedar', 'Amber', 'Patchouli'],
    },
    vectors: { freshGreen: 7.4, citrusAquatic: 9.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 2.5, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#FDE047', glassTint: '#713F12', capFinish: 'gold', shape: 'architectural' },
  },
  {
    id: 'mykonos-glitch',
    name: 'Glitch',
    house: 'Mykonos',
    line: 'Extrait Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Citrus, Pineapple, Birch & Ambergris Woods',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 9.2,
    notes: {
      top: ['Bergamot', 'Grapefruit', 'Pineapple', 'Apple'],
      heart: ['Juniper Berry', 'Birch', 'Pink Pepper'],
      base: ['Dry Woods', 'Ambergris', 'Vetiver', 'Musk'],
    },
    vectors: { freshGreen: 7.2, citrusAquatic: 8.5, woodyEarthy: 7.8, spicyResinous: 4.0, sweetGourmand: 2.6, leatherSmoky: 4.4 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'architectural' },
  },
  {
    id: 'mykonos-on-the-rocks',
    name: 'On The Rocks',
    house: 'Mykonos',
    line: 'Extrait Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Cinnamon, Cardamom, Vanilla & Praline',
    priceTag: 'Global Catalog',
    macerationDays: 45,
    macerationTargetDays: 45,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Cinnamon', 'Cardamom', 'Orange Blossom', 'Bergamot'],
      heart: ['Bourbon Vanilla', 'Elemi'],
      base: ['Praline', 'Musk', 'Ambroxan', 'Guaiac Wood'],
    },
    vectors: { freshGreen: 1.4, citrusAquatic: 2.0, woodyEarthy: 6.2, spicyResinous: 8.5, sweetGourmand: 8.8, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'copper', shape: 'architectural' },
  },
  {
    id: 'mykonos-bonfire-vanilla',
    name: 'Bonfire Vanilla',
    house: 'Mykonos',
    line: 'Extrait Collection',
    inUserCollection: false,
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Cloves, Chestnut, Guaiac Smoke & Vanilla',
    priceTag: 'Global Catalog',
    macerationDays: 45,
    macerationTargetDays: 45,
    skinChemistryScore: 8.5,
    notes: {
      top: ['Cloves', 'Pink Pepper', 'Orange Blossom'],
      heart: ['Chestnut', 'Guaiac Wood', 'Juniper'],
      base: ['Roasted Vanilla', 'Peru Balsam', 'Cashmeran'],
    },
    vectors: { freshGreen: 1.0, citrusAquatic: 0.8, woodyEarthy: 8.2, spicyResinous: 7.8, sweetGourmand: 8.0, leatherSmoky: 8.6 },
    bottleStyle: { liquidColor: '#9A3412', glassTint: '#431407', capFinish: 'obsidian', shape: 'architectural' },
  },
  {
    id: 'lagerfeld-bois-vetiver',
    name: 'Bois de Vétiver',
    house: 'Karl Lagerfeld',
    line: 'Les Parfums Matières',
    inUserCollection: false,
    concentration: 'EDT',
    role: 'BRIDGE',
    inspiredBy: 'Blood Orange, Mint, Vetiver & Ambroxan',
    priceTag: 'Global Catalog',
    macerationDays: 30,
    macerationTargetDays: 30,
    skinChemistryScore: 9.1,
    notes: {
      top: ['Blood Orange', 'Pink Grapefruit', 'Mint'],
      heart: ['Vetiver', 'Geranium', 'Rose'],
      base: ['Ambroxan', 'Patchouli', 'Musk'],
    },
    vectors: { freshGreen: 7.4, citrusAquatic: 7.2, woodyEarthy: 8.8, spicyResinous: 3.5, sweetGourmand: 1.4, leatherSmoky: 2.6 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#1E293B', capFinish: 'obsidian', shape: 'tall-modern' },
  },
];

export const LAYERING_PRESETS: LayeringPreset[] = [
  {
    id: 'mint-vanilla-contrast',
    title: 'Spiced Vanilla × Iced Mint',
    nicheTarget: 'Warm Gourmand-Spice × Crisp Aromatic Lift',
    anchorId: 'afnan-9pm',
    topLiftId: 'boss-bottled-unlimited',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.5,
    longevityLabel: '9–11 hrs',
    sillageProfile: 'Rich Vanilla-Spice & Mint-Pineapple Lift',
    notes: 'Iced mint, violet leaf & pineapple lift warm vanilla-spice density for balanced indoor and outdoor wear.',
  },
  {
    id: 'cardamom-mint-balance',
    title: 'Cardamom Chestnut × Crisp Lift',
    nicheTarget: 'Spiced Amber-Wood × Botanical Freshness',
    anchorId: 'la-rive-heroic-man',
    topLiftId: 'boss-bottled-unlimited',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 7.0,
    longevityLabel: '6–8 hrs',
    sillageProfile: 'Warm Chestnut-Cardamom & Fresh Top',
    notes: 'Warm cardamom & chestnut balanced by bright mint and pineapple so indoor heat stays effortless.',
  },
  {
    id: 'green-kiwi-anchor',
    title: 'Green Kiwi & Moss × Warm Base',
    nicheTarget: 'High-Contrast Green-Woody Tension',
    anchorId: 'afnan-9pm',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.0,
    longevityLabel: '8–10 hrs',
    sillageProfile: 'Crisp Kiwi-Cedar & Sweet Amber Base',
    notes: 'Sharp green kiwi, rosemary & cedarwood create structural contrast against a sweet amber-vanilla foundation.',
  },
  {
    id: 'ambroxan-green-bridge',
    title: 'Ambroxan Woods × Green Leaf',
    nicheTarget: 'Clean Modern Woody-Aromatic',
    anchorId: 'la-rive-extreme-story',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 7.0,
    longevityLabel: '6–8 hrs',
    sillageProfile: 'Dry Ambroxan, Vetiver & Green Kiwi',
    notes: 'Dry ambroxan and bergamot give crisp projection without heavy sweetness.',
  },
  {
    id: 'marine-moss-signature',
    title: 'Marine Citrus × Green Moss',
    nicheTarget: 'Airy Aquatic-Botanical Profile',
    anchorId: 'coach-green',
    topLiftId: 'la-rive-aqua',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 6.0,
    longevityLabel: '5–7 hrs',
    sillageProfile: 'Cool Marine Citrus & Green Moss',
    notes: 'Light, refreshing daytime pairing built around green botanicals and cool marine citrus.',
  },
  {
    id: 'leather-green-fig',
    title: 'Dry Leather × Green Fig & Mint',
    nicheTarget: 'Maison Crivelli-Style Friction Profile',
    anchorId: 'afnan-rare-carbon',
    topLiftId: 'jpg-paradise-garden',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.2,
    longevityLabel: '10–13 hrs',
    sillageProfile: 'Supple Leather vs. Green Fig & Mint',
    notes: 'High-contrast pairing pitting dry violet-leather against vibrant green fig, mint, and watery coconut.',
  },
  {
    id: 'spiced-praline-citrus',
    title: 'Spiced Praline × Sparkling Citrus',
    nicheTarget: 'Parfums de Marly-Style Warm-Bright Dualism',
    anchorId: 'afnan-historic-sahara',
    topLiftId: 'mykonos-inception',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.0,
    longevityLabel: '11–14 hrs',
    sillageProfile: 'Spiced Vanilla-Praline & Citron-Tea Lift',
    notes: 'Spiced bourbon vanilla & praline ventilated by sparkling citron, ginger, and black tea.',
  },
  {
    id: 'vetiver-birch-pineapple',
    title: 'Dry Vetiver × Crisp Fruit & Birch',
    nicheTarget: 'Creed-Style Airy Woods & Fruit',
    anchorId: 'lagerfeld-bois-vetiver',
    topLiftId: 'mykonos-glitch',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.4,
    longevityLabel: '8–10 hrs',
    sillageProfile: 'Dry Vetiver, Birch & Crisp Pineapple',
    notes: 'Clean blood-orange vetiver foundation paired with bright pineapple, grapefruit, and smoky birch.',
  },
  {
    id: 'resinous-extrait-lift',
    title: 'Resinous Extrait × Botanical Extrait',
    nicheTarget: 'Nishane-Style High-Density Evolution',
    anchorId: 'afnan-9pm-elixir',
    topLiftId: 'afnan-rare-reef',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.3,
    longevityLabel: '12–14 hrs',
    sillageProfile: 'Cardamom-Labdanum & Green Fig-Blackcurrant',
    notes: 'Dense cardamom, leather, and labdanum offset by bright blackcurrant, citron, and green fig.',
  },
];

export const NICHE_HOUSES_MATRIX: NicheHouseProfile[] = [
  {
    id: 'pdm',
    house: 'Parfums de Marly',
    dnaSignature:
      'Balanced contrast: either crisp green apple, kiwi, or vetiver freshness (Greenley / Sedley) or warm cardamom-vanilla spice lifted by mint and citrus (Layton / Althaïr).',
    sampleRecipeId: 'mint-vanilla-contrast',
    sampleRecipeLabel: 'Warm Vanilla-Spice Anchor (2) + Iced Mint & Pineapple Lift (3)',
    extraitRecipeId: 'spiced-praline-citrus',
    extraitRecipeLabel: 'Spiced Vanilla-Praline Base (1–2) + Citron, Ginger & Tea Lift (3)',
    contrastRule:
      'Anchor warm spice and vanilla low on the chest; project bright mint, citrus, or green fruit from the upper neck.',
  },
  {
    id: 'creed',
    house: 'Creed',
    dnaSignature:
      'Transparent, luminous citrus, pineapple, birch, and vetiver clarity with dry ambergris depth and zero heavy gourmand syrup.',
    sampleRecipeId: 'ambroxan-green-bridge',
    sampleRecipeLabel: 'Aromatic Ambroxan & Bergamot (2) + Crisp Green Kiwi & Cedar Lift (3)',
    extraitRecipeId: 'vetiver-birch-pineapple',
    extraitRecipeLabel: 'Dry Vetiver & Blood Orange (2) + Pineapple, Birch & Citrus Lift (3)',
    contrastRule:
      'Keep sweetness restrained; prioritize dry woods, vetiver, birch, and sparkling citrus diffusion.',
  },
  {
    id: 'nishane',
    house: 'Nishane',
    dnaSignature:
      'High-concentration structural density with multi-stage evolution—spiced resins, woods, and botanical openings with long wear.',
    sampleRecipeId: 'cardamom-mint-balance',
    sampleRecipeLabel: 'Spiced Cardamom-Chestnut Base (2) + Iced Mint & Pineapple Lift (3)',
    extraitRecipeId: 'resinous-extrait-lift',
    extraitRecipeLabel: 'Cardamom, Leather & Labdanum (1) + Blackcurrant, Citron & Green Fig (3)',
    contrastRule:
      'Use a restrained 1:2 or 1:3 anchor-to-lift ratio so rich resins never overwhelm nearby air.',
  },
  {
    id: 'crivelli',
    house: 'Maison Crivelli',
    dnaSignature:
      'Deliberate olfactory friction: colliding dark leather, smoke, or deep woods against electric green fig, tropical fruit, or mint.',
    sampleRecipeId: 'green-kiwi-anchor',
    sampleRecipeLabel: 'Sweet-Spiced Amber Anchor (2) + Sharp Green Kiwi & Moss (3)',
    extraitRecipeId: 'leather-green-fig',
    extraitRecipeLabel: 'Dry Violet-Leather Anchor (1) + Green Fig, Mint & Coconut Lift (3)',
    contrastRule:
      'Lean into contrast rather than uniformity—let cool green and fruit top notes cut through dense bases.',
  },
];

export const INITIAL_SPRAY_ZONES: SprayZoneState[] = [
  { zoneId: 'chest', label: 'Center Chest (Thermal Core)', region: 'CORE', x: 150, y: 158, anchorSprays: 2, topLiftSprays: 0 },
  { zoneId: 'collarbone-l', label: 'Left Collarbone', region: 'CORE', x: 112, y: 114, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'collarbone-r', label: 'Right Collarbone', region: 'CORE', x: 188, y: 114, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-l', label: 'Left Side of Neck', region: 'UPPER', x: 128, y: 80, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-r', label: 'Right Side of Neck', region: 'UPPER', x: 172, y: 80, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'nape', label: 'Nape of Neck (Sillage Trail)', region: 'UPPER', x: 150, y: 50, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-l', label: 'Left Wrist (Pulse)', region: 'PULSE', x: 52, y: 246, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-r', label: 'Right Wrist (Pulse)', region: 'PULSE', x: 248, y: 246, anchorSprays: 0, topLiftSprays: 0 },
];

export const CONCENTRATION_MULTIPLIER: Record<ConcentrationType, number> = {
  EDT: 0.88,
  EDP: 1.05,
  Extrait: 1.28,
  Oil: 1.38,
};

export function calculateTelemetry(
  anchor: FragranceEntity,
  topLift: FragranceEntity,
  sprayZones: SprayZoneState[]
): TelemetryResult {
  const totalAnchorSprays = sprayZones.reduce((sum, z) => sum + z.anchorSprays, 0);
  const totalTopSprays = sprayZones.reduce((sum, z) => sum + z.topLiftSprays, 0);

  const effAnchorSprays = Math.max(totalAnchorSprays, 1);
  const effTopSprays = Math.max(totalTopSprays, 1);

  const aMult =
    CONCENTRATION_MULTIPLIER[anchor.concentration] *
    (1 + Math.min(anchor.macerationDays, 120) / 700);
  const tMult =
    CONCENTRATION_MULTIPLIER[topLift.concentration] *
    (1 + Math.min(topLift.macerationDays, 120) / 700);

  const aWeight = effAnchorSprays * aMult;
  const tWeight = effTopSprays * tMult;
  const totalWeight = aWeight + tWeight;

  const keys: (keyof OlfactoryVectors)[] = [
    'freshGreen',
    'citrusAquatic',
    'woodyEarthy',
    'spicyResinous',
    'sweetGourmand',
    'leatherSmoky',
  ];

  const combinedVectors: OlfactoryVectors = {
    freshGreen: 0,
    citrusAquatic: 0,
    woodyEarthy: 0,
    spicyResinous: 0,
    sweetGourmand: 0,
    leatherSmoky: 0,
  };

  keys.forEach((k) => {
    const raw = (anchor.vectors[k] * aWeight + topLift.vectors[k] * tWeight) / totalWeight;
    combinedVectors[k] = Number(Math.min(10, raw * 1.12).toFixed(1));
  });

  const brightAxis = (combinedVectors.freshGreen + combinedVectors.citrusAquatic) / 2;
  const darkAxis =
    (combinedVectors.woodyEarthy + combinedVectors.spicyResinous + combinedVectors.leatherSmoky) / 3;
  const balanceFactor = 1 - Math.abs(brightAxis - darkAxis) / 10;
  const magnitudeFactor = (brightAxis + darkAxis) / 20;
  const tensionScore = Math.round(Math.min(99, Math.max(22, balanceFactor * magnitudeFactor * 148)));

  const sweetLoad =
    (anchor.vectors.sweetGourmand * aWeight + topLift.vectors.sweetGourmand * tWeight) / 2.2;
  const upperNeckAnchor = sprayZones
    .filter((z) => z.region === 'UPPER')
    .reduce((sum, z) => sum + z.anchorSprays, 0);

  let cloyingRisk: 'LOW' | 'MODERATE' | 'HIGH' = 'LOW';
  let cloyingMessage =
    'Balanced contrast & breathable air. Fresh lift prevents indoor heat fatigue.';

  if (sweetLoad > 17.5 || (anchor.concentration === 'Extrait' && totalAnchorSprays >= 3) || upperNeckAnchor >= 2) {
    cloyingRisk = 'HIGH';
    cloyingMessage =
      upperNeckAnchor >= 2
        ? 'Thermal Alert: Heavy anchor placed too high on neck. Relocate anchor sprays to center chest.'
        : 'High gourmand/extrait load. Reduce Anchor to 1–2 sprays or boost crisp mint/green Top-Lift.';
  } else if (sweetLoad > 11.5 || totalAnchorSprays >= 3) {
    cloyingRisk = 'MODERATE';
    cloyingMessage =
      'Rich cold-weather density. Ideal outdoors; keep chest sprays covered inside warm rooms.';
  }

  const skinMatchRaw =
    ((anchor.skinChemistryScore * aWeight + topLift.skinChemistryScore * tWeight) / totalWeight) * 10;
  const skinChemistryMatch = Math.round(Math.min(99, skinMatchRaw));

  const projectionScore = Number(
    Math.min(
      9.8,
      4.5 + aMult * 1.65 + tMult * 1.25 + (totalAnchorSprays + totalTopSprays) * 0.22
    ).toFixed(1)
  );
  const estimatedLongevityHours = Number(
    Math.min(
      15.0,
      5.4 + aMult * 2.7 + tMult * 1.35 + (totalAnchorSprays + totalTopSprays) * 0.24
    ).toFixed(1)
  );
  const sillageRadiusMeters = Number(
    Math.min(3.4, 0.85 + (aWeight * 0.27 + tWeight * 0.33)).toFixed(1)
  );
  const totalMlAtomized = Number(((totalAnchorSprays + totalTopSprays) * 0.1).toFixed(2));

  const hourlyCurve: HourlyCurvePoint[] = Array.from({ length: 15 }, (_, hour) => {
    const topDecay = Math.min(
      100,
      Math.round(92 * tMult * Math.exp(-0.21 * hour) * (0.75 + effTopSprays * 0.12))
    );
    const anchorPeak =
      hour <= 2
        ? 56 + hour * 16
        : Math.round(95 * aMult * Math.exp(-0.085 * (hour - 2)) * (0.75 + effAnchorSprays * 0.12));
    const anchorIntensity = Math.min(100, Math.max(8, anchorPeak));
    const totalProjection = Math.min(100, Math.round(topDecay * 0.48 + anchorIntensity * 0.62));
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
    projectionScore,
    totalMlAtomized,
    estimatedLongevityHours,
    sillageRadiusMeters,
    hourlyCurve,
  };
}
