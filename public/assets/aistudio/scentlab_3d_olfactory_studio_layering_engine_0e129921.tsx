import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FlaskConical,
  Layers,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  Sliders,
  Database,
  Code2,
  RotateCcw,
  Plus,
  Download,
  Copy,
  Check,
  Droplets,
  Flame,
  Wind,
  Activity,
  Award,
  Clock,
  Search,
  User,
  Crown,
  Eye
} from 'lucide-react';

/**
 * ============================================================================
 * 1. DETERMINISTIC DATA MODEL & TYPES (BLUEPRINT)
 * ============================================================================
 */
const TYPESCRIPT_BLUEPRINT = `// ScentLab Core TypeScript Schema v2.4 (PWA & Tauri Ready)
export type FragranceStatus = 'OWNED' | 'WISHLIST' | 'TESTED_WIN' | 'CATALOG';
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
  status: FragranceStatus;
  concentration: ConcentrationType;
  role: LayeringRole;
  inspiredBy?: string;
  priceInfo?: string;
  macerationDays: number;
  skinChemistryScore: number; // 1.0 - 10.0 calibrated to user skin
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  vectors: OlfactoryVectors;
  bottleStyle: {
    liquidColor: string;
    glassTint: string;
    capFinish: 'silver' | 'gold' | 'obsidian' | 'copper';
    shape: BottleShape;
  };
}

export interface SprayZoneAllocation {
  zoneId: string;
  label: string;
  region: 'UPPER' | 'CORE' | 'PULSE';
  anchorSprays: number;
  topLiftSprays: number;
}

export interface TelemetryOutput {
  combinedVectors: OlfactoryVectors;
  tensionScore: number;        // 0 - 100% (Fresh/Green vs Dark/Woody contrast)
  skinChemistryMatch: number;  // 0 - 100%
  cloyingRisk: 'LOW' | 'MODERATE' | 'HIGH';
  cloyingMessage: string;
  totalMlAtomized: number;
  estimatedLongevityHours: number;
  sillageRadiusMeters: number;
  hourlyCurve: Array<{ hour: number; topLiftIntensity: number; anchorIntensity: number; totalProjection: number }>;
}`;

/**
 * ============================================================================
 * 2. INITIAL FRAGRANCE DATABASE (ALL DISCUSSED HOUSES & BOTTLES)
 * ============================================================================
 */
const INITIAL_FRAGRANCES = [
  // --- OWNED & CORE BENCH ---
  {
    id: 'jpg-paradise-garden',
    name: 'Le Beau Paradise Garden',
    house: 'Jean Paul Gaultier',
    line: 'Le Beau',
    status: 'TESTED_WIN',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Signature Green-Fig Powerhouse',
    priceInfo: 'Verified Skin Champion',
    macerationDays: 45,
    skinChemistryScore: 9.8,
    notes: {
      top: ['Green Watery Notes', 'Mint', 'Ginger', 'Aquatic Accord'],
      heart: ['Green Fig', 'Coconut', 'Salt'],
      base: ['Sandalwood', 'Tonka Bean']
    },
    vectors: { freshGreen: 9.6, citrusAquatic: 7.4, woodyEarthy: 6.2, spicyResinous: 3.5, sweetGourmand: 5.4, leatherSmoky: 1.0 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'flask-elixir' }
  },
  {
    id: 'coach-green',
    name: 'Coach Green',
    house: 'Coach',
    line: 'Men',
    status: 'OWNED',
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Crisp Kiwi & Moss Signature',
    priceInfo: 'Owned Bench',
    macerationDays: 120,
    skinChemistryScore: 9.4,
    notes: {
      top: ['Kiwi', 'Bergamot'],
      heart: ['Rosemary', 'Geranium'],
      base: ['Cedarwood', 'Crystal Moss']
    },
    vectors: { freshGreen: 9.2, citrusAquatic: 6.8, woodyEarthy: 6.5, spicyResinous: 3.0, sweetGourmand: 2.2, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#34D399', glassTint: '#065F46', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'la-rive-aqua',
    name: 'La Rive Aqua',
    house: 'La Rive',
    line: 'Classic Fresh',
    status: 'OWNED',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Acqua di Giò DNA',
    priceInfo: 'Owned Bench',
    macerationDays: 180,
    skinChemistryScore: 8.5,
    notes: {
      top: ['Marine Notes', 'Bergamot', 'Lemon'],
      heart: ['Rosemary', 'Coriander', 'Jasmine'],
      base: ['White Musk', 'Cedar', 'Oakmoss']
    },
    vectors: { freshGreen: 6.5, citrusAquatic: 9.4, woodyEarthy: 4.5, spicyResinous: 2.0, sweetGourmand: 1.2, leatherSmoky: 0.5 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'la-rive-extreme-story',
    name: 'Extreme Story',
    house: 'La Rive',
    line: 'Modern Spicy',
    status: 'OWNED',
    concentration: 'EDP',
    role: 'BRIDGE',
    inspiredBy: 'Dior Sauvage DNA',
    priceInfo: 'Owned Bench',
    macerationDays: 150,
    skinChemistryScore: 8.2,
    notes: {
      top: ['Bergamot', 'Elemi'],
      heart: ['Cardamom', 'Geranium', 'Violet Leaf'],
      base: ['Ambroxan', 'Vetiver', 'Amber', 'Leather']
    },
    vectors: { freshGreen: 5.2, citrusAquatic: 6.0, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 2.5, leatherSmoky: 4.8 },
    bottleStyle: { liquidColor: '#60A5FA', glassTint: '#1E3A8A', capFinish: 'obsidian', shape: 'tall-modern' }
  },
  {
    id: 'la-rive-heroic-man',
    name: 'Heroic Man',
    house: 'La Rive',
    line: 'Warm Spicy',
    status: 'OWNED',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Emporio Armani Stronger With You DNA',
    priceInfo: 'Owned Bench',
    macerationDays: 140,
    skinChemistryScore: 7.8,
    notes: {
      top: ['Cardamom', 'Pink Pepper', 'Violet Leaf'],
      heart: ['Sage', 'Apple', 'Cinnamon'],
      base: ['Vanilla', 'Chestnut', 'Tonka Bean', 'Amberwood']
    },
    vectors: { freshGreen: 2.2, citrusAquatic: 1.5, woodyEarthy: 4.5, spicyResinous: 7.5, sweetGourmand: 8.4, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'obsidian', shape: 'tall-modern' }
  },
  {
    id: 'boss-bottled-limited',
    name: 'Hugo Boss Bottled Limited',
    house: 'Hugo Boss',
    line: 'Boss Bottled',
    status: 'OWNED',
    concentration: 'EDP',
    role: 'BRIDGE',
    inspiredBy: 'Crisp Apple & Spiced Woods',
    priceInfo: 'Owned Bench',
    macerationDays: 200,
    skinChemistryScore: 8.1,
    notes: {
      top: ['Crisp Apple', 'Bergamot'],
      heart: ['Cinnamon', 'Clove', 'Geranium'],
      base: ['Sandalwood', 'Cedar', 'Vetiver']
    },
    vectors: { freshGreen: 4.8, citrusAquatic: 4.2, woodyEarthy: 7.2, spicyResinous: 6.8, sweetGourmand: 5.5, leatherSmoky: 1.5 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'jpg-le-male-elixir',
    name: 'Le Male Elixir',
    house: 'Jean Paul Gaultier',
    line: 'Le Male',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Honey, Tobacco & Tonka Powerhouse',
    priceInfo: 'Tested on Left Hand',
    macerationDays: 0,
    skinChemistryScore: 7.4,
    notes: {
      top: ['Lavender', 'Mint'],
      heart: ['Vanilla', 'Benzoin'],
      base: ['Honey', 'Tonka Bean', 'Tobacco']
    },
    vectors: { freshGreen: 2.5, citrusAquatic: 1.0, woodyEarthy: 4.2, spicyResinous: 7.2, sweetGourmand: 9.6, leatherSmoky: 4.5 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'gold', shape: 'flask-elixir' }
  },

  // --- WISHLIST / HOUSE OF THÊOM & DRUGSTORE ---
  {
    id: 'theom-royal-affair',
    name: 'Royal Affair',
    house: 'House of Thêom',
    line: 'Royal Collection',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Warm Spiced Caramel & Amber Woods',
    priceInfo: '€24,99 Kruidvat',
    macerationDays: 0,
    skinChemistryScore: 8.3,
    notes: {
      top: ['Cinnamon', 'Spiced Bergamot'],
      heart: ['Caramel', 'Warm Resins', 'Floral Accord'],
      base: ['Vanilla', 'Amber', 'Sandalwood']
    },
    vectors: { freshGreen: 1.2, citrusAquatic: 1.5, woodyEarthy: 5.8, spicyResinous: 8.4, sweetGourmand: 8.8, leatherSmoky: 2.2 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#451A03', capFinish: 'gold', shape: 'faceted-royal' }
  },
  {
    id: 'theom-heavens-reserve',
    name: "Heaven's Reserve",
    house: 'House of Thêom',
    line: 'Reserve Gold',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Kilian Angels’ Share / Boozy Cognac Praline',
    priceInfo: '€24,99 / €34,99 Duo Set',
    macerationDays: 0,
    skinChemistryScore: 8.1,
    notes: {
      top: ['Cognac', 'Cinnamon Bark'],
      heart: ['Hazelnut Praline', 'Oakwood', 'Tonka Bean'],
      base: ['Madagascar Vanilla', 'Sandalwood', 'Candied Almond']
    },
    vectors: { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 6.2, spicyResinous: 8.6, sweetGourmand: 9.4, leatherSmoky: 2.8 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'gold', shape: 'faceted-royal' }
  },
  {
    id: 'lattafa-khamrah',
    name: 'Khamrah',
    house: 'Lattafa',
    line: 'Luxury Arabic',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Kilian Angels’ Share / Dates & Praline Twist',
    priceInfo: '€25,00 Kruidvat',
    macerationDays: 0,
    skinChemistryScore: 8.2,
    notes: {
      top: ['Cinnamon', 'Nutmeg', 'Bergamot'],
      heart: ['Dates', 'Praline', 'Tuberose', 'Mahonial'],
      base: ['Vanilla', 'Tonka Bean', 'Amberwood', 'Myrrh', 'Benzoin']
    },
    vectors: { freshGreen: 0.5, citrusAquatic: 1.2, woodyEarthy: 5.5, spicyResinous: 8.8, sweetGourmand: 9.7, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#78350F', capFinish: 'gold', shape: 'architectural' }
  },
  {
    id: 'lagerfeld-bois-vetiver',
    name: 'Bois de Vétiver',
    house: 'Karl Lagerfeld',
    line: 'Les Parfums Matières',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'BRIDGE',
    inspiredBy: 'Dry Vetiver, Blood Orange & Ambroxan',
    priceInfo: 'Drugstore / Designer Value',
    macerationDays: 0,
    skinChemistryScore: 9.1,
    notes: {
      top: ['Blood Orange', 'Pink Grapefruit', 'Mint'],
      heart: ['Vetiver', 'Geranium', 'Rose'],
      base: ['Ambroxan', 'Patchouli', 'Musk']
    },
    vectors: { freshGreen: 7.4, citrusAquatic: 7.2, woodyEarthy: 8.8, spicyResinous: 3.5, sweetGourmand: 1.4, leatherSmoky: 2.6 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#1E293B', capFinish: 'obsidian', shape: 'tall-modern' }
  },
  {
    id: 'jimmy-choo-man-aqua',
    name: 'Jimmy Choo Man Aqua',
    house: 'Jimmy Choo',
    line: 'Man',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Marine Cardamom & Grapefruit',
    priceInfo: 'Designer Fresh',
    macerationDays: 0,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Cardamom', 'Grapefruit'],
      heart: ['Sea Water', 'Clary Sage'],
      base: ['Patchouli', 'Moss']
    },
    vectors: { freshGreen: 6.8, citrusAquatic: 9.1, woodyEarthy: 5.2, spicyResinous: 3.6, sweetGourmand: 1.8, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#0EA5E9', glassTint: '#0369A1', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'chanel-allure-homme-sport',
    name: 'Allure Homme Sport',
    house: 'Chanel',
    line: 'Allure',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Creamy Mandarin, Aldehydes & Tonka',
    priceInfo: 'Sample Tested',
    macerationDays: 0,
    skinChemistryScore: 8.9,
    notes: {
      top: ['Mandarin', 'Orange', 'Sea Notes', 'Aldehydes'],
      heart: ['Black Pepper', 'Neroli', 'Cedar'],
      base: ['Tonka Bean', 'Vanilla', 'White Musk', 'Amber']
    },
    vectors: { freshGreen: 5.0, citrusAquatic: 8.8, woodyEarthy: 5.4, spicyResinous: 4.0, sweetGourmand: 5.2, leatherSmoky: 0.6 },
    bottleStyle: { liquidColor: '#94A3B8', glassTint: '#334155', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'armani-code',
    name: 'Armani Code',
    house: 'Giorgio Armani',
    line: 'Code',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'ANCHOR',
    inspiredBy: 'Olive Blossom, Leather & Tonka',
    priceInfo: 'Sample Tested',
    macerationDays: 0,
    skinChemistryScore: 8.4,
    notes: {
      top: ['Bergamot', 'Lemon'],
      heart: ['Star Anise', 'Olive Blossom', 'Guaiac Wood'],
      base: ['Leather', 'Tobacco', 'Tonka Bean']
    },
    vectors: { freshGreen: 2.5, citrusAquatic: 4.0, woodyEarthy: 6.8, spicyResinous: 7.2, sweetGourmand: 6.8, leatherSmoky: 6.4 },
    bottleStyle: { liquidColor: '#475569', glassTint: '#0F172A', capFinish: 'obsidian', shape: 'tall-modern' }
  },
  {
    id: 'tommy-hilfiger-tommy',
    name: 'Tommy',
    house: 'Tommy Hilfiger',
    line: 'Classic',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Mint, Green Apple & Crisp Citrus',
    priceInfo: 'Drugstore Classic',
    macerationDays: 0,
    skinChemistryScore: 8.3,
    notes: {
      top: ['Mint', 'Bergamot', 'Grapefruit', 'Lavender'],
      heart: ['Granny Smith Apple', 'Cranberry', 'Yellow Rose'],
      base: ['Cotton Flower', 'Cactus', 'Amber']
    },
    vectors: { freshGreen: 8.0, citrusAquatic: 7.8, woodyEarthy: 3.5, spicyResinous: 2.2, sweetGourmand: 3.0, leatherSmoky: 0.4 },
    bottleStyle: { liquidColor: '#7DD3FC', glassTint: '#0284C7', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'van-gils-frosted',
    name: 'Frosted',
    house: 'Van Gils',
    line: 'Frosted',
    status: 'WISHLIST',
    concentration: 'EDT',
    role: 'TOP_LIFT',
    inspiredBy: 'Cool Citrus & Aromatic Herbs',
    priceInfo: 'Drugstore Fresh',
    macerationDays: 0,
    skinChemistryScore: 7.9,
    notes: {
      top: ['Frosted Citrus', 'Bergamot', 'Mint'],
      heart: ['Aromatic Herbs', 'Lavender'],
      base: ['Clean Woods', 'White Musk']
    },
    vectors: { freshGreen: 6.6, citrusAquatic: 8.4, woodyEarthy: 4.6, spicyResinous: 2.4, sweetGourmand: 1.5, leatherSmoky: 0.5 },
    bottleStyle: { liquidColor: '#BAE6FD', glassTint: '#0369A1', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'jawhara-sweet-dates',
    name: 'Sweet Dates',
    house: 'Jawhara',
    line: 'Arabian Collection',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Caramelized Dates & Raspberry Amber',
    priceInfo: 'Drugstore Arabian',
    macerationDays: 0,
    skinChemistryScore: 7.9,
    notes: {
      top: ['Raspberry', 'Davana'],
      heart: ['Dates', 'Caramelized Amber'],
      base: ['Vanilla', 'Cedarwood']
    },
    vectors: { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 4.8, spicyResinous: 6.5, sweetGourmand: 9.5, leatherSmoky: 1.5 },
    bottleStyle: { liquidColor: '#C2410C', glassTint: '#431407', capFinish: 'gold', shape: 'faceted-royal' }
  },
  {
    id: 'jawhara-golden-nectar',
    name: 'Golden Nectar',
    house: 'Jawhara',
    line: 'Arabian Collection',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Pear, Bergamot & Creamy Vanilla Flower',
    priceInfo: 'Drugstore Arabian',
    macerationDays: 0,
    skinChemistryScore: 8.1,
    notes: {
      top: ['Bergamot', 'Juicy Pear'],
      heart: ['Ylang-Ylang', 'Vanilla Flower'],
      base: ['White Musk', 'Vetiver']
    },
    vectors: { freshGreen: 4.2, citrusAquatic: 6.4, woodyEarthy: 4.5, spicyResinous: 2.5, sweetGourmand: 6.5, leatherSmoky: 0.5 },
    bottleStyle: { liquidColor: '#FACC15', glassTint: '#713F12', capFinish: 'gold', shape: 'faceted-royal' }
  },
  {
    id: 'swiss-arabian-shaghaf-oud',
    name: 'Shaghaf Oud',
    house: 'Swiss Arabian',
    line: 'Shaghaf',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Lancôme Oud Bouquet / Saffron Rose Oud',
    priceInfo: 'Oriental Powerhouse',
    macerationDays: 0,
    skinChemistryScore: 8.0,
    notes: {
      top: ['Saffron', 'Oud'],
      heart: ['Damask Rose', 'Praline', 'Oud'],
      base: ['Agarwood (Oud)', 'Vanilla']
    },
    vectors: { freshGreen: 0.5, citrusAquatic: 0.5, woodyEarthy: 8.2, spicyResinous: 9.0, sweetGourmand: 8.5, leatherSmoky: 7.4 },
    bottleStyle: { liquidColor: '#EAB308', glassTint: '#713F12', capFinish: 'gold', shape: 'architectural' }
  },

  // --- AFNAN CATALOG ---
  {
    id: 'afnan-rare-reef',
    name: 'Rare Reef',
    house: 'Afnan',
    line: 'Rare Extrait',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Green Fig, Mint, Blackcurrant & Amberwood',
    priceInfo: 'Notino Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.6,
    notes: {
      top: ['Blackcurrant', 'Orange', 'Citron', 'Mint', 'Coriander', 'Grapefruit'],
      heart: ['Apricot', 'Basil', 'Rose', 'Violet Leaf'],
      base: ['Fig', 'Dates', 'Ambrette', 'Amberwood']
    },
    vectors: { freshGreen: 9.4, citrusAquatic: 8.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 5.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#0284C7', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'afnan-historic-sahara',
    name: 'Historic Sahara',
    house: 'Afnan',
    line: 'Historic Extrait',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Parfums de Marly Althaïr',
    priceInfo: '€30,00 Notino (met code)',
    macerationDays: 0,
    skinChemistryScore: 8.7,
    notes: {
      top: ['Bergamot', 'Cinnamon', 'Cardamom'],
      heart: ['Elemi', 'Bourbon Vanilla', 'Sugar'],
      base: ['Musk', 'Almond', 'Tonka Bean', 'Woods', 'Praline', 'Ambroxan']
    },
    vectors: { freshGreen: 1.5, citrusAquatic: 2.2, woodyEarthy: 6.4, spicyResinous: 8.6, sweetGourmand: 8.9, leatherSmoky: 2.2 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#7C2D12', capFinish: 'copper', shape: 'architectural' }
  },
  {
    id: 'afnan-stardust',
    name: 'Stardust',
    house: 'Afnan',
    line: 'Extrait 2026',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'BRIDGE',
    inspiredBy: 'Sparkling Aldehydic Citrus over Cognac & Caramel',
    priceInfo: '€52,00 Notino (met code)',
    macerationDays: 0,
    skinChemistryScore: 8.8,
    notes: {
      top: ['Bergamot', 'Mandarin', 'Grapefruit', 'Orange', 'Aldehydes'],
      heart: ['Caramel', 'Cinnamon', 'Cognac'],
      base: ['Woods', 'Amber', 'Sandalwood', 'Myrrh', 'Tonka Bean', 'Oak', 'Musk']
    },
    vectors: { freshGreen: 3.2, citrusAquatic: 7.6, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 7.8, leatherSmoky: 2.5 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#92400E', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'afnan-rare-carbon',
    name: 'Rare Carbon',
    house: 'Afnan',
    line: 'Rare',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'Tom Ford Ombré Leather',
    priceInfo: 'Notino Archive',
    macerationDays: 0,
    skinChemistryScore: 9.0,
    notes: {
      top: ['Leather', 'Violet Leaf', 'Cinnamon Bark', 'Nutmeg'],
      heart: ['Rose', 'Violet', 'Cedarwood', 'Agarwood (Oud)'],
      base: ['Vetiver', 'Sandalwood', 'Amber']
    },
    vectors: { freshGreen: 4.5, citrusAquatic: 1.2, woodyEarthy: 8.4, spicyResinous: 6.2, sweetGourmand: 1.8, leatherSmoky: 9.4 },
    bottleStyle: { liquidColor: '#94A3B8', glassTint: '#1E293B', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'afnan-9pm',
    name: '9 PM',
    house: 'Afnan',
    line: '9 Series',
    status: 'CATALOG',
    concentration: 'EDP',
    role: 'ANCHOR',
    inspiredBy: 'JPG Ultra Male',
    priceInfo: '€25,99 Kruidvat',
    macerationDays: 0,
    skinChemistryScore: 7.9,
    notes: {
      top: ['Apple', 'Cinnamon', 'Wild Lavender', 'Bergamot'],
      heart: ['Orange Blossom', 'Lily-of-the-Valley'],
      base: ['Vanilla', 'Tonka Bean', 'Amber', 'Patchouli']
    },
    vectors: { freshGreen: 2.0, citrusAquatic: 3.2, woodyEarthy: 3.8, spicyResinous: 6.5, sweetGourmand: 9.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#0F172A', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'afnan-9pm-elixir',
    name: '9 PM Elixir',
    house: 'Afnan',
    line: '9 Series Extrait',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Dark Spiced Leather & Labdanum',
    priceInfo: 'Notino Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Nutmeg', 'Cardamom', 'Elemi'],
      heart: ['Leather', 'Lavandin'],
      base: ['Labdanum', 'Cistus', 'Patchouli', 'Vanilla']
    },
    vectors: { freshGreen: 1.8, citrusAquatic: 1.4, woodyEarthy: 7.2, spicyResinous: 8.8, sweetGourmand: 6.8, leatherSmoky: 7.6 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#291509', capFinish: 'obsidian', shape: 'tall-modern' }
  },
  {
    id: 'afnan-9pm-rebel',
    name: '9 PM Rebel',
    house: 'Afnan',
    line: '9 Series',
    status: 'CATALOG',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Pineapple, Oakmoss & Dry Woods',
    priceInfo: 'Notino Archive',
    macerationDays: 0,
    skinChemistryScore: 8.8,
    notes: {
      top: ['Pineapple', 'Green Apple', 'Mandarin'],
      heart: ['Cedarwood', 'Oakmoss', 'Vanilla'],
      base: ['Dry Woods', 'Caramel', 'Ambergris']
    },
    vectors: { freshGreen: 7.2, citrusAquatic: 6.8, woodyEarthy: 7.8, spicyResinous: 3.5, sweetGourmand: 5.6, leatherSmoky: 3.2 },
    bottleStyle: { liquidColor: '#EF4444', glassTint: '#450A0A', capFinish: 'silver', shape: 'tall-modern' }
  },
  {
    id: 'afnan-turathi-electric',
    name: 'Turathi Electric',
    house: 'Afnan',
    line: 'Turathi',
    status: 'WISHLIST',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Sparkling Citrus & Modern Musk',
    priceInfo: '€34,70 Notino',
    macerationDays: 0,
    skinChemistryScore: 8.7,
    notes: {
      top: ['Zesty Citrus', 'Bergamot', 'Mandarin'],
      heart: ['Aromatic Herbs', 'Crisp Woods'],
      base: ['Clean Amber', 'White Musk']
    },
    vectors: { freshGreen: 6.5, citrusAquatic: 9.0, woodyEarthy: 5.2, spicyResinous: 2.8, sweetGourmand: 2.4, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#22D3EE', glassTint: '#164E63', capFinish: 'obsidian', shape: 'faceted-royal' }
  },
  {
    id: 'afnan-turathi-blue',
    name: 'Turathi Homme Blue',
    house: 'Afnan',
    line: 'Turathi',
    status: 'CATALOG',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Bvlgari Tygar',
    priceInfo: '€36,10 Notino',
    macerationDays: 0,
    skinChemistryScore: 8.9,
    notes: {
      top: ['Grapefruit', 'Bergamot'],
      heart: ['Amber', 'Woody Notes'],
      base: ['Musk', 'Patchouli', 'Spices']
    },
    vectors: { freshGreen: 5.5, citrusAquatic: 9.2, woodyEarthy: 6.6, spicyResinous: 4.5, sweetGourmand: 2.2, leatherSmoky: 1.5 },
    bottleStyle: { liquidColor: '#3B82F6', glassTint: '#1E3A8A', capFinish: 'silver', shape: 'faceted-royal' }
  },
  {
    id: 'afnan-supremacy-silver',
    name: 'Supremacy Silver',
    house: 'Afnan',
    line: 'Supremacy',
    status: 'CATALOG',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Creed Aventus',
    priceInfo: 'Notino Archive',
    macerationDays: 0,
    skinChemistryScore: 9.0,
    notes: {
      top: ['Pineapple', 'Blackcurrant', 'Bergamot', 'Apple'],
      heart: ['Birch', 'Patchouli', 'Moroccan Jasmine', 'Rose'],
      base: ['Musk', 'Oakmoss', 'Ambergris', 'Vanilla']
    },
    vectors: { freshGreen: 6.8, citrusAquatic: 7.4, woodyEarthy: 7.6, spicyResinous: 3.4, sweetGourmand: 3.2, leatherSmoky: 5.8 },
    bottleStyle: { liquidColor: '#CBD5E1', glassTint: '#334155', capFinish: 'silver', shape: 'flask-elixir' }
  },
  {
    id: 'afnan-supremacy-noi',
    name: 'Supremacy Not Only Intense',
    house: 'Afnan',
    line: 'Supremacy Extrait',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Nishane Hacivat / Creed Aventus Extrait',
    priceInfo: 'Notino Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.1,
    notes: {
      top: ['Blackcurrant', 'Bergamot', 'Apple'],
      heart: ['Oakmoss', 'Patchouli', 'Lavender'],
      base: ['Ambergris', 'Musk', 'Saffron']
    },
    vectors: { freshGreen: 6.4, citrusAquatic: 6.5, woodyEarthy: 8.8, spicyResinous: 5.6, sweetGourmand: 2.8, leatherSmoky: 6.5 },
    bottleStyle: { liquidColor: '#475569', glassTint: '#0F172A', capFinish: 'obsidian', shape: 'flask-elixir' }
  },
  {
    id: 'afnan-9am-dive',
    name: '9 AM Dive',
    house: 'Afnan',
    line: '9 Series',
    status: 'CATALOG',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: 'Bleu de Chanel / YSL Y Aquatic Twist',
    priceInfo: 'Notino Archive',
    macerationDays: 0,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Lemon', 'Pink Pepper', 'Mint', 'Blackcurrant'],
      heart: ['Apple', 'Incense', 'Cedar'],
      base: ['Ginger', 'Sandalwood', 'Patchouli', 'Jasmine']
    },
    vectors: { freshGreen: 7.5, citrusAquatic: 8.8, woodyEarthy: 5.8, spicyResinous: 3.8, sweetGourmand: 2.6, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#06B6D4', glassTint: '#155E75', capFinish: 'silver', shape: 'tall-modern' }
  },

  // --- MYKONOS EXTRAIT CATALOG ---
  {
    id: 'mykonos-inception',
    name: 'Inception',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Louis Vuitton Imagination',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.5,
    notes: {
      top: ['Citron', 'Calabrian Bergamot', 'Sicilian Orange'],
      heart: ['Nigerian Ginger', 'Tunisian Neroli', 'Ceylon Cinnamon'],
      base: ['Chinese Black Tea', 'Ambroxan', 'Guaiac Wood', 'Olibanum']
    },
    vectors: { freshGreen: 7.8, citrusAquatic: 9.4, woodyEarthy: 6.2, spicyResinous: 4.8, sweetGourmand: 2.4, leatherSmoky: 1.8 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'mykonos-sorrento',
    name: 'Sorrento',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Sospiro Vibrato',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.3,
    notes: {
      top: ['Grapefruit', 'Bergamot', 'Jasmine', 'Magnolia'],
      heart: ['Ginger', 'Herbal Notes', 'Powdery Accord'],
      base: ['Musk', 'Cedar', 'Amber', 'Patchouli']
    },
    vectors: { freshGreen: 7.4, citrusAquatic: 9.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 2.5, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#FDE047', glassTint: '#713F12', capFinish: 'gold', shape: 'architectural' }
  },
  {
    id: 'mykonos-glitch',
    name: 'Glitch',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'WISHLIST',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Creed Aventus / Roja Elysium',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.2,
    notes: {
      top: ['Bergamot', 'Grapefruit', 'Pineapple', 'Apple'],
      heart: ['Juniper Berry', 'Birch', 'Pink Pepper'],
      base: ['Dry Woods', 'Ambergris', 'Vetiver', 'Musk']
    },
    vectors: { freshGreen: 7.2, citrusAquatic: 8.5, woodyEarthy: 7.8, spicyResinous: 4.0, sweetGourmand: 2.6, leatherSmoky: 4.4 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'architectural' }
  },
  {
    id: 'mykonos-slow-living',
    name: 'Slow Living',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'MFK Petit Matin',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.8,
    notes: {
      top: ['Litsea Cubeba', 'Calabrian Lemon', 'Orange Blossom'],
      heart: ['Lavandin', 'Hawthorn'],
      base: ['Ambroxan', 'White Musk']
    },
    vectors: { freshGreen: 7.0, citrusAquatic: 9.0, woodyEarthy: 4.0, spicyResinous: 1.8, sweetGourmand: 2.2, leatherSmoky: 0.4 },
    bottleStyle: { liquidColor: '#E0F2FE', glassTint: '#0369A1', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'mykonos-dreamscape',
    name: 'Dreamscape',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'BRIDGE',
    inspiredBy: 'SHL God of Fire',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.7,
    notes: {
      top: ['Mango', 'Lemon', 'Pink Pepper', 'Ginger'],
      heart: ['Coumarin', 'Jasmine', 'Dry Woods'],
      base: ['Oud', 'Amber', 'Nagarmotha', 'Musk']
    },
    vectors: { freshGreen: 5.8, citrusAquatic: 7.5, woodyEarthy: 6.8, spicyResinous: 5.5, sweetGourmand: 6.4, leatherSmoky: 3.2 },
    bottleStyle: { liquidColor: '#FB923C', glassTint: '#7C2D12', capFinish: 'gold', shape: 'architectural' }
  },
  {
    id: 'mykonos-empire',
    name: 'Empire / Imperium',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Creed Virgin Island Water / LV Afternoon Swim',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.1,
    notes: {
      top: ['Key Lime', 'Sicilian Mandarin', 'Bergamot'],
      heart: ['Coconut Water', 'Ginger', 'White Florals'],
      base: ['White Rum', 'Sugar Cane', 'Clean Musk']
    },
    vectors: { freshGreen: 6.8, citrusAquatic: 9.5, woodyEarthy: 3.2, spicyResinous: 2.5, sweetGourmand: 4.8, leatherSmoky: 0.4 },
    bottleStyle: { liquidColor: '#2DD4BF', glassTint: '#115E59', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'mykonos-on-the-rocks',
    name: 'On The Rocks',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Parfums de Marly Althaïr',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.6,
    notes: {
      top: ['Cinnamon', 'Cardamom', 'Orange Blossom', 'Bergamot'],
      heart: ['Bourbon Vanilla', 'Elemi'],
      base: ['Praline', 'Musk', 'Ambroxan', 'Guaiac Wood']
    },
    vectors: { freshGreen: 1.4, citrusAquatic: 2.0, woodyEarthy: 6.2, spicyResinous: 8.5, sweetGourmand: 8.8, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'copper', shape: 'architectural' }
  },
  {
    id: 'mykonos-reflection-elixir',
    name: 'Reflection Elixir',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'TOP_LIFT',
    inspiredBy: 'Louis Vuitton Symphony',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 9.0,
    notes: {
      top: ['Grapefruit', 'Bergamot', 'Ginger'],
      heart: ['Aromatic Zest', 'Soft Florals'],
      base: ['Ambroxan', 'Clean Woods', 'Musk']
    },
    vectors: { freshGreen: 6.5, citrusAquatic: 9.4, woodyEarthy: 5.0, spicyResinous: 3.8, sweetGourmand: 2.8, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#A5F3FC', glassTint: '#155E75', capFinish: 'silver', shape: 'architectural' }
  },
  {
    id: 'mykonos-bonfire-vanilla',
    name: 'Bonfire Vanilla',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'ANCHOR',
    inspiredBy: 'Maison Margiela By the Fireplace',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.5,
    notes: {
      top: ['Cloves', 'Pink Pepper', 'Orange Blossom'],
      heart: ['Chestnut', 'Guaiac Wood', 'Juniper'],
      base: ['Roasted Vanilla', 'Peru Balsam', 'Cashmeran']
    },
    vectors: { freshGreen: 1.0, citrusAquatic: 0.8, woodyEarthy: 8.2, spicyResinous: 7.8, sweetGourmand: 8.0, leatherSmoky: 8.6 },
    bottleStyle: { liquidColor: '#9A3412', glassTint: '#431407', capFinish: 'obsidian', shape: 'architectural' }
  },
  {
    id: 'mykonos-untamed',
    name: 'Untamed',
    house: 'Mykonos',
    line: 'Extrait Collection',
    status: 'CATALOG',
    concentration: 'Extrait',
    role: 'BRIDGE',
    inspiredBy: 'Byredo Bal d’Afrique',
    priceInfo: 'Mykonos Extrait',
    macerationDays: 0,
    skinChemistryScore: 8.9,
    notes: {
      top: ['Amalfi Lemon', 'Tagetes', 'Blackcurrant', 'Bergamot'],
      heart: ['Violet', 'Cyclamen', 'Jasmine'],
      base: ['Vetiver', 'Musk', 'Amber', 'Virginia Cedar']
    },
    vectors: { freshGreen: 6.8, citrusAquatic: 7.6, woodyEarthy: 7.4, spicyResinous: 3.0, sweetGourmand: 4.2, leatherSmoky: 1.4 },
    bottleStyle: { liquidColor: '#FBBF24', glassTint: '#78350F', capFinish: 'gold', shape: 'architectural' }
  }
];

/**
 * ============================================================================
 * 3. ROYAL NICHE TARGET PRESETS
 * ============================================================================
 */
const NICHE_TARGET_PRESETS = [
  {
    id: 'crivelli-friction',
    house: 'Maison Crivelli',
    subtitle: 'Sharp Friction: Green Fig/Fruit vs. Dark Leather/Wood',
    description: 'High-tension contrast inspired by Oud Maracujá & Cuir Infrarouge: dry leather/wood anchor pierced by vibrant green fig & mint.',
    anchorId: 'afnan-rare-carbon',
    topLiftId: 'jpg-paradise-garden',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#10B981'
  },
  {
    id: 'pdm-greenley',
    house: 'Parfums de Marly (Fresh/Green)',
    subtitle: 'Greenley / Sedley Polished Contrast',
    description: 'Dry vetiver & ambroxan foundation supporting crisp green kiwi, rosemary & moss lift without syrupy weight.',
    anchorId: 'lagerfeld-bois-vetiver',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    accent: '#34D399'
  },
  {
    id: 'pdm-althair',
    house: 'Parfums de Marly (Spiced Royal)',
    subtitle: 'Althaïr / Layton Balanced Warmth',
    description: 'Spiced cinnamon-praline Extrait base ventilated with sparkling citrus-tea Extrait lift so it never becomes cloying.',
    anchorId: 'afnan-historic-sahara',
    topLiftId: 'mykonos-inception',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#F59E0B'
  },
  {
    id: 'creed-airy',
    house: 'Creed',
    subtitle: 'Transparent Citrus, Pineapple, Birch & Vetiver',
    description: 'Airy, crisp niche architecture with zero heavy gourmand syrup—built for all-day clarity and clean sillage.',
    anchorId: 'lagerfeld-bois-vetiver',
    topLiftId: 'mykonos-glitch',
    anchorSprays: 2,
    topLiftSprays: 3,
    accent: '#38BDF8'
  },
  {
    id: 'nishane-extrait',
    house: 'Nishane',
    subtitle: 'Extrait Density & Evolving Drydown',
    description: 'High-concentration spiced/smoky Extrait anchor (max 1–2 sprays) topped with expressive green-fig Extrait lift.',
    anchorId: 'afnan-9pm-elixir',
    topLiftId: 'afnan-rare-reef',
    anchorSprays: 1,
    topLiftSprays: 3,
    accent: '#C084FC'
  }
];

const INITIAL_SPRAY_ZONES = [
  { zoneId: 'chest', label: 'Center Chest', region: 'CORE', x: 150, y: 155, anchorSprays: 1, topLiftSprays: 0 },
  { zoneId: 'collarbone-l', label: 'Left Collarbone', region: 'CORE', x: 112, y: 112, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'collarbone-r', label: 'Right Collarbone', region: 'CORE', x: 188, y: 112, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-l', label: 'Left Neck', region: 'UPPER', x: 128, y: 80, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-r', label: 'Right Neck', region: 'UPPER', x: 172, y: 80, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'nape', label: 'Nape of Neck (Sillage)', region: 'UPPER', x: 150, y: 52, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-l', label: 'Left Wrist', region: 'PULSE', x: 52, y: 245, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-r', label: 'Right Wrist', region: 'PULSE', x: 248, y: 245, anchorSprays: 0, topLiftSprays: 0 }
];

const CONCENTRATION_MULTIPLIER = {
  EDT: 0.85,
  EDP: 1.0,
  Extrait: 1.25,
  Oil: 1.35
};

/**
 * ============================================================================
 * 4. DETERMINISTIC OLFACTORY TELEMETRY ENGINE
 * ============================================================================
 */
function calculateTelemetry(anchor, topLift, sprayZones) {
  const totalAnchorSprays = sprayZones.reduce((sum, z) => sum + z.anchorSprays, 0);
  const totalTopSprays = sprayZones.reduce((sum, z) => sum + z.topLiftSprays, 0);

  const effAnchorSprays = Math.max(totalAnchorSprays, 1);
  const effTopSprays = Math.max(totalTopSprays, 1);

  const aMult = CONCENTRATION_MULTIPLIER[anchor.concentration] * (1 + Math.min(anchor.macerationDays, 90) / 600);
  const tMult = CONCENTRATION_MULTIPLIER[topLift.concentration] * (1 + Math.min(topLift.macerationDays, 90) / 600);

  const aWeight = effAnchorSprays * aMult;
  const tWeight = effTopSprays * tMult;
  const totalWeight = aWeight + tWeight;

  const keys = ['freshGreen', 'citrusAquatic', 'woodyEarthy', 'spicyResinous', 'sweetGourmand', 'leatherSmoky'];
  const combinedVectors = {};

  keys.forEach((k) => {
    const raw = (anchor.vectors[k] * aWeight + topLift.vectors[k] * tWeight) / totalWeight;
    combinedVectors[k] = Number(Math.min(10, raw * 1.12).toFixed(1));
  });

  // Tension Score: contrast between Fresh/Green/Citrus and Woody/Spicy/Leather
  const brightAxis = (combinedVectors.freshGreen + combinedVectors.citrusAquatic) / 2;
  const darkAxis = (combinedVectors.woodyEarthy + combinedVectors.spicyResinous + combinedVectors.leatherSmoky) / 3;
  const balanceFactor = 1 - Math.abs(brightAxis - darkAxis) / 10;
  const magnitudeFactor = (brightAxis + darkAxis) / 20;
  const tensionScore = Math.round(Math.min(99, Math.max(18, balanceFactor * magnitudeFactor * 145)));

  // Cloying Risk Check
  const sweetLoad = (anchor.vectors.sweetGourmand * aWeight + topLift.vectors.sweetGourmand * tWeight) / 2.2;
  const upperNeckAnchor = sprayZones
    .filter((z) => z.region === 'UPPER')
    .reduce((sum, z) => sum + z.anchorSprays, 0);

  let cloyingRisk = 'LOW';
  let cloyingMessage = 'Optimal structural air & contrast. Fresh/woody lift keeps the base breathable.';
  if (sweetLoad > 17 || (anchor.concentration === 'Extrait' && totalAnchorSprays >= 3) || upperNeckAnchor >= 2) {
    cloyingRisk = 'HIGH';
    cloyingMessage =
      upperNeckAnchor >= 2
        ? 'Anchor sprayed too high on neck! Move heavy base sprays to chest/collarbone.'
        : 'High gourmand/extrait density detected. Reduce Anchor to 1 spray or boost green/citrus lift.';
  } else if (sweetLoad > 11.5 || totalAnchorSprays >= 3) {
    cloyingRisk = 'MODERATE';
    cloyingMessage = 'Rich evening density. Best suited for cool weather (<15°C) or open-air sillage.';
  }

  // Skin Chemistry Match (weighted toward user's proven green/fig/woody affinity)
  const skinMatchRaw =
    ((anchor.skinChemistryScore * aWeight + topLift.skinChemistryScore * tWeight) / totalWeight) * 10;
  const skinChemistryMatch = Math.round(Math.min(99, skinMatchRaw));

  // Longevity & Sillage
  const estimatedLongevityHours = Number(
    Math.min(15.5, 6.2 + aMult * 2.8 + tMult * 1.4 + (totalAnchorSprays + totalTopSprays) * 0.25).toFixed(1)
  );
  const sillageRadiusMeters = Number(
    Math.min(3.4, 0.9 + (aWeight * 0.28 + tWeight * 0.34)).toFixed(1)
  );
  const totalMlAtomized = Number(((totalAnchorSprays + totalTopSprays) * 0.1).toFixed(2));

  // 14-Hour Decay & Fusion Curve
  const hourlyCurve = Array.from({ length: 15 }, (_, hour) => {
    const topDecay = Math.min(100, Math.round(92 * tMult * Math.exp(-0.21 * hour) * (0.75 + effTopSprays * 0.12)));
    const anchorPeak =
      hour <= 2
        ? 55 + hour * 16
        : Math.round(95 * aMult * Math.exp(-0.085 * (hour - 2)) * (0.75 + effAnchorSprays * 0.12));
    const anchorIntensity = Math.min(100, Math.max(8, anchorPeak));
    const totalProjection = Math.min(100, Math.round(topDecay * 0.48 + anchorIntensity * 0.62));
    return {
      hour,
      topLiftIntensity: Math.max(4, topDecay),
      anchorIntensity,
      totalProjection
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
    hourlyCurve
  };
}

/**
 * ============================================================================
 * 5. INTERACTIVE 3D/CANVAS STUDIO STAGE COMPONENT
 * ============================================================================
 */
function BottleStudioStage({ anchor, topLift, telemetry }) {
  const canvasRef = useRef(null);
  const [rotation, setRotation] = useState({ yaw: 0.28, pitch: 0.12 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const [studioLight, setStudioLight] = useState('cyan'); // 'cyan' | 'amber' | 'neutral'

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let time = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const capColors = {
      silver: ['#F8FAFC', '#94A3B8', '#334155'],
      gold: ['#FEF08A', '#D97706', '#78350F'],
      obsidian: ['#475569', '#1E293B', '#020617'],
      copper: ['#FED7AA', '#C2410C', '#431407']
    };

    const drawBottle = (cx, cy, scale, frag, roleLabel, phaseOffset) => {
      const yawOffset = Math.sin(rotation.yaw + phaseOffset) * 18;
      const pitchSquash = 1 - Math.abs(rotation.pitch) * 0.18;

      const w = (frag.bottleStyle.shape === 'flask-elixir' ? 76 : frag.bottleStyle.shape === 'faceted-royal' ? 84 : 74) * scale;
      const h = (frag.bottleStyle.shape === 'tall-modern' ? 142 : 128) * scale * pitchSquash;
      const bx = cx - w / 2 + yawOffset * 0.4;
      const by = cy - h / 2;

      ctx.save();

      // Floor reflection / aura
      const auraGrad = ctx.createRadialGradient(cx + yawOffset * 0.4, by + h + 16, 4, cx + yawOffset * 0.4, by + h + 16, w * 1.15);
      auraGrad.addColorStop(0, frag.bottleStyle.liquidColor + '55');
      auraGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(cx + yawOffset * 0.4, by + h + 16, w * 1.05, 18 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Outer glass body
      const radius = frag.bottleStyle.shape === 'flask-elixir' ? 24 * scale : frag.bottleStyle.shape === 'faceted-royal' ? 14 * scale : 10 * scale;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, radius);
      const glassGrad = ctx.createLinearGradient(bx, by, bx + w, by + h);
      glassGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
      glassGrad.addColorStop(0.35, frag.bottleStyle.glassTint + '66');
      glassGrad.addColorStop(0.85, frag.bottleStyle.glassTint + 'AA');
      glassGrad.addColorStop(1, 'rgba(255,255,255,0.18)');
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.stroke();

      // Inner liquid chamber with animated meniscus wave
      const pad = 6 * scale;
      const lx = bx + pad;
      const lw = w - pad * 2;
      const lh = (h - pad * 2) * 0.82;
      const ly = by + h - pad - lh;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(lx, ly, lw, lh, Math.max(4, radius - 4));
      ctx.clip();

      const liqGrad = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
      liqGrad.addColorStop(0, frag.bottleStyle.liquidColor + 'CC');
      liqGrad.addColorStop(0.5, frag.bottleStyle.liquidColor + '99');
      liqGrad.addColorStop(1, frag.bottleStyle.glassTint + 'EE');
      ctx.fillStyle = liqGrad;
      ctx.fillRect(lx, ly, lw, lh);

      // Wave shimmer on top of liquid
      ctx.beginPath();
      ctx.moveTo(lx, ly + 4);
      for (let x = 0; x <= lw; x += 6) {
        const wy = ly + 3 + Math.sin(time * 2.2 + x * 0.08 + phaseOffset) * 2.2;
        ctx.lineTo(lx + x, wy);
      }
      ctx.lineTo(lx + lw, ly + 14);
      ctx.lineTo(lx, ly + 14);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();
      ctx.restore();

      // 3D Glass specular highlight
      ctx.beginPath();
      ctx.roundRect(bx + 7 * scale + yawOffset * 0.15, by + 10 * scale, 6 * scale, h - 20 * scale, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fill();

      // Metallic Collar & Cap
      const collarW = 24 * scale;
      const collarH = 10 * scale;
      const capW = frag.bottleStyle.shape === 'architectural' ? 42 * scale : 32 * scale;
      const capH = 28 * scale;
      const cStops = capColors[frag.bottleStyle.capFinish] || capColors.silver;

      const capGrad = ctx.createLinearGradient(cx - capW / 2, by - capH, cx + capW / 2, by);
      capGrad.addColorStop(0, cStops[0]);
      capGrad.addColorStop(0.5, cStops[1]);
      capGrad.addColorStop(1, cStops[2]);

      // Collar
      ctx.fillStyle = capGrad;
      ctx.fillRect(cx - collarW / 2 + yawOffset * 0.4, by - collarH, collarW, collarH);

      // Cap
      ctx.beginPath();
      ctx.roundRect(cx - capW / 2 + yawOffset * 0.4, by - collarH - capH, capW, capH, 5 * scale);
      ctx.fillStyle = capGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Obsidian Studio Label Plate
      const plateW = w * 0.76;
      const plateH = h * 0.42;
      const px = bx + (w - plateW) / 2;
      const py = by + h * 0.34;
      ctx.fillStyle = 'rgba(7, 11, 20, 0.84)';
      ctx.beginPath();
      ctx.roundRect(px, py, plateW, plateH, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Label Text
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${Math.max(8, Math.round(8.5 * scale))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(frag.house.toUpperCase().slice(0, 14), px + plateW / 2, py + 14 * scale);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 ${Math.max(9, Math.round(10 * scale))}px ui-sans-serif, system-ui, sans-serif`;
      const shortName = frag.name.length > 14 ? frag.name.slice(0, 13) + '…' : frag.name;
      ctx.fillText(shortName, px + plateW / 2, py + 29 * scale);

      ctx.fillStyle = frag.bottleStyle.liquidColor;
      ctx.font = `600 ${Math.max(7, Math.round(8 * scale))}px ui-monospace, monospace`;
      ctx.fillText(frag.concentration.toUpperCase(), px + plateW / 2, py + 42 * scale);

      // Role badge under bottle
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillText(roleLabel, cx + yawOffset * 0.4, by + h + 34);

      ctx.restore();
    };

    const render = () => {
      time += 0.016;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);

      // Studio ambient backdrop lighting
      const bgGlowColor =
        studioLight === 'cyan'
          ? 'rgba(14, 165, 233, 0.14)'
          : studioLight === 'amber'
          ? 'rgba(245, 158, 11, 0.14)'
          : 'rgba(148, 163, 184, 0.11)';

      const bgGrad = ctx.createRadialGradient(width / 2, height * 0.46, 20, width / 2, height * 0.46, Math.max(width, height) * 0.6);
      bgGrad.addColorStop(0, bgGlowColor);
      bgGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Perspective studio grid floor
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      const horizonY = height * 0.72;
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(width / 2 + i * 36, horizonY);
        ctx.lineTo(width / 2 + i * 110, height);
        ctx.stroke();
      }
      for (let r = 0; r < 4; r++) {
        const y = horizonY + r * 24;
        ctx.beginPath();
        ctx.moveTo(width * 0.12, y);
        ctx.lineTo(width * 0.88, y);
        ctx.stroke();
      }

      // Floating olfactory molecular particles
      const allNotes = [...topLift.notes.top.slice(0, 2), ...anchor.notes.base.slice(0, 2)];
      allNotes.forEach((note, idx) => {
        const angle = time * 0.45 + (idx * Math.PI) / 2 + rotation.yaw;
        const rx = width * 0.34;
        const ry = height * 0.24;
        const px = width / 2 + Math.cos(angle) * rx;
        const py = height * 0.44 + Math.sin(angle) * ry;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = idx < 2 ? topLift.bottleStyle.liquidColor + '66' : anchor.bottleStyle.liquidColor + '66';
        ctx.lineWidth = 1;
        const textW = ctx.measureText(note).width + 18;
        ctx.beginPath();
        ctx.roundRect(px - textW / 2, py - 11, textW, 22, 11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '500 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(note, px, py + 3.5);
        ctx.restore();
      });

      // Fusion energy bridge arc between Anchor & Top-Lift
      const leftX = width * 0.35;
      const rightX = width * 0.65;
      const centerY = height * 0.49;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX, centerY);
      ctx.quadraticCurveTo(width / 2, centerY - 52 - Math.sin(time * 2) * 8, rightX, centerY);
      const bridgeGrad = ctx.createLinearGradient(leftX, centerY, rightX, centerY);
      bridgeGrad.addColorStop(0, anchor.bottleStyle.liquidColor + '99');
      bridgeGrad.addColorStop(0.5, '#38BDF8CC');
      bridgeGrad.addColorStop(1, topLift.bottleStyle.liquidColor + '99');
      ctx.strokeStyle = bridgeGrad;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -time * 18;
      ctx.stroke();
      ctx.restore();

      const scale = Math.min(1.15, Math.max(0.82, width / 540));
      drawBottle(leftX, centerY, scale, anchor, 'BASE ANCHOR', 0);
      drawBottle(rightX, centerY, scale, topLift, 'TOP-LIFT', 1.4);

      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [anchor, topLift, rotation, studioLight]);

  const handlePointerDown = (e) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setRotation((prev) => ({
      yaw: prev.yaw + dx * 0.012,
      pitch: Math.max(-0.5, Math.min(0.5, prev.pitch + dy * 0.008))
    }));
  };

  const handlePointerUp = () => setIsDragging(false);

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] rounded-2xl bg-[#060911] border border-slate-800/80 overflow-hidden select-none">
      {/* Top Studio HUD */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 border border-slate-800/90 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono tracking-wider text-slate-300 uppercase">
            3D Studio Stage • Drag to Orbit
          </span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-950/80 border border-slate-800/90 rounded-full p-1 backdrop-blur-md">
          {['cyan', 'amber', 'neutral'].map((mode) => (
            <button
              key={mode}
              onClick={() => setStudioLight(mode)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase transition ${
                studioLight === mode
                  ? 'bg-slate-800 text-white border border-slate-600'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* Bottom Telemetry Strip inside Stage */}
      <div className="absolute bottom-3 left-3 right-3 z-10 grid grid-cols-3 gap-2 pointer-events-none">
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Tension Score</div>
          <div className="text-sm sm:text-base font-semibold text-cyan-400">{telemetry.tensionScore}% Contrast</div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Longevity Est.</div>
          <div className="text-sm sm:text-base font-semibold text-emerald-400">{telemetry.estimatedLongevityHours} hrs</div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Sillage Radius</div>
          <div className="text-sm sm:text-base font-semibold text-amber-400">{telemetry.sillageRadiusMeters} m trail</div>
        </div>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * 6. 14-HOUR DECAY & PROJECTION CURVE CHART
 * ============================================================================
 */
function LongevityCurveChart({ hourlyCurve }) {
  const w = 420;
  const h = 150;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toPoints = (key) =>
    hourlyCurve
      .map((d, i) => {
        const x = padL + (i / (hourlyCurve.length - 1)) * plotW;
        const y = padT + plotH - (d[key] / 100) * plotH;
        return `${x},${y}`;
      })
      .join(' ');

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
        {[0, 50, 100].map((val) => {
          const y = padT + plotH - (val / 100) * plotH;
          return (
            <g key={val}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 text-[9px] font-mono">
                {val}%
              </text>
            </g>
          );
        })}

        {[0, 3, 7, 11, 14].map((hr) => {
          const x = padL + (hr / 14) * plotW;
          return (
            <text key={hr} x={x} y={h - 6} textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
              {hr}h
            </text>
          );
        })}

        {/* Anchor curve */}
        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="4 3"
          points={toPoints('anchorIntensity')}
        />
        {/* Top-Lift curve */}
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
          points={toPoints('topLiftIntensity')}
        />
        {/* Combined Fusion Projection */}
        <polyline
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          points={toPoints('totalProjection')}
        />
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] font-mono text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-sky-400 inline-block" /> Fusion Sillage
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> Top-Lift (0–4h)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-amber-400 inline-block" /> Base Anchor (4–14h)
        </span>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * 7. ANATOMICAL SPRAY-ZONE BODY MAP COMPONENT
 * ============================================================================
 */
function AnatomicalBodyMap({ sprayZones, setSprayZones, anchor, topLift }) {
  const [selectedZoneId, setSelectedZoneId] = useState('chest');

  const activeZone = sprayZones.find((z) => z.zoneId === selectedZoneId) || sprayZones[0];

  const updateSpray = (zoneId, type, delta) => {
    setSprayZones((prev) =>
      prev.map((z) => {
        if (z.zoneId !== zoneId) return z;
        const nextVal = Math.max(0, Math.min(4, z[type] + delta));
        return { ...z, [type]: nextVal };
      })
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Interactive Silhouette */}
      <div className="lg:col-span-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 flex flex-col items-center justify-center relative">
        <div className="w-full flex items-center justify-between mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Anatomical Spray-Zone Silhouette
          </span>
          <button
            onClick={() => setSprayZones(INITIAL_SPRAY_ZONES)}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Sprays
          </button>
        </div>

        <svg viewBox="0 0 300 310" className="w-full max-w-[320px] h-auto">
          {/* Stylized Upper Body Wireframe */}
          <defs>
            <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.16)" />
              <stop offset="100%" stopColor="rgba(15, 23, 42, 0.35)" />
            </linearGradient>
          </defs>

          {/* Head & Neck */}
          <ellipse cx="150" cy="34" rx="22" ry="26" fill="url(#bodyGrad)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
          <path
            d="M136,58 L134,88 L90,104 L62,155 L42,248 L64,254 L86,172 L96,285 L204,285 L214,172 L236,254 L258,248 L238,155 L210,104 L166,88 L164,58 Z"
            fill="url(#bodyGrad)"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Anatomical guide lines */}
          <line x1="150" y1="88" x2="150" y2="270" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
          <path d="M98,112 Q150,126 202,112" fill="none" stroke="rgba(148,163,184,0.18)" />

          {/* Interactive Spray Nodes */}
          {sprayZones.map((zone) => {
            const total = zone.anchorSprays + zone.topLiftSprays;
            const isSelected = zone.zoneId === selectedZoneId;
            return (
              <g
                key={zone.zoneId}
                onClick={() => setSelectedZoneId(zone.zoneId)}
                className="cursor-pointer"
              >
                {total > 0 && (
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={14 + total * 5}
                    fill={zone.anchorSprays > 0 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(16, 185, 129, 0.22)'}
                  />
                )}
                <circle
                  cx={zone.x}
                  cy={zone.y}
                  r={isSelected ? 11 : 8.5}
                  fill={total > 0 ? '#0F172A' : 'rgba(15, 23, 42, 0.85)'}
                  stroke={isSelected ? '#38BDF8' : total > 0 ? '#10B981' : '#64748B'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                {total > 0 && (
                  <text
                    x={zone.x}
                    y={zone.y + 3.5}
                    textAnchor="middle"
                    className="fill-white text-[10px] font-mono font-bold"
                  >
                    {total}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/60 border border-amber-400" /> Anchor Zone
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/60 border border-emerald-400" /> Top-Lift Zone
          </span>
        </div>
      </div>

      {/* Zone Controls & Rules */}
      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[11px] font-mono uppercase text-cyan-400">Selected Target Zone</span>
              <h3 className="text-lg font-semibold text-white">{activeZone.label}</h3>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-xs font-mono text-slate-300">
              {activeZone.region}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Anchor Spray Control */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-amber-500/25">
              <div className="text-xs font-mono text-amber-400 uppercase mb-1">Base-Heavy Anchor</div>
              <div className="text-sm font-medium text-slate-200 truncate mb-3">{anchor.name}</div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => updateSpray(activeZone.zoneId, 'anchorSprays', -1)}
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold"
                >
                  -
                </button>
                <span className="text-lg font-mono font-bold text-amber-400">
                  {activeZone.anchorSprays} sprays
                </span>
                <button
                  onClick={() => updateSpray(activeZone.zoneId, 'anchorSprays', 1)}
                  className="w-9 h-9 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {/* Top-Lift Spray Control */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-emerald-500/25">
              <div className="text-xs font-mono text-emerald-400 uppercase mb-1">Top-Lift Layer</div>
              <div className="text-sm font-medium text-slate-200 truncate mb-3">{topLift.name}</div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => updateSpray(activeZone.zoneId, 'topLiftSprays', -1)}
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold"
                >
                  -
                </button>
                <span className="text-lg font-mono font-bold text-emerald-400">
                  {activeZone.topLiftSprays} sprays
                </span>
                <button
                  onClick={() => updateSpray(activeZone.zoneId, 'topLiftSprays', 1)}
                  className="w-9 h-9 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* All Zones Quick Table */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
            Active Spray Distribution Matrix
          </h4>
          <div className="space-y-2">
            {sprayZones.map((z) => (
              <div
                key={z.zoneId}
                onClick={() => setSelectedZoneId(z.zoneId)}
                className={`flex items-center justify-between px-3 py-2 rounded-lg border cursor-pointer transition ${
                  z.zoneId === selectedZoneId
                    ? 'bg-slate-800/80 border-cyan-500/40'
                    : 'bg-slate-950/50 border-slate-800/60 hover:border-slate-700'
                }`}
              >
                <span className="text-xs font-medium text-slate-200">{z.label}</span>
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-amber-400">Anchor: {z.anchorSprays}</span>
                  <span className="text-emerald-400">Lift: {z.topLiftSprays}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ============================================================================
 * 8. MAIN SCENTLAB STUDIO APPLICATION
 * ============================================================================
 */
export default function App() {
  const STORAGE_KEY = 'scentlab_studio_state_v2';

  const [fragrances, setFragrances] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.fragrances) && parsed.fragrances.length > 0) {
          return parsed.fragrances;
        }
      }
    } catch (e) {
      // Fallback to defaults
    }
    return INITIAL_FRAGRANCES;
  });

  const [activeTab, setActiveTab] = useState('studio'); // 'studio' | 'bodymap' | 'vault' | 'blueprint'
  const [anchorId, setAnchorId] = useState('afnan-rare-carbon');
  const [topLiftId, setTopLiftId] = useState('jpg-paradise-garden');
  const [activePresetId, setActivePresetId] = useState('crivelli-friction');
  const [sprayZones, setSprayZones] = useState(INITIAL_SPRAY_ZONES);

  // Vault Filters
  const [houseFilter, setHouseFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Custom Bottle Modal State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBottle, setNewBottle] = useState({
    name: '',
    house: '',
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: '',
    topNote: 'Bergamot',
    baseNote: 'Cedarwood'
  });

  const [copiedCode, setCopiedCode] = useState(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ fragrances }));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [fragrances]);

  const anchor = useMemo(
    () => fragrances.find((f) => f.id === anchorId) || fragrances[0],
    [fragrances, anchorId]
  );

  const topLift = useMemo(
    () => fragrances.find((f) => f.id === topLiftId) || fragrances[1],
    [fragrances, topLiftId]
  );

  const telemetry = useMemo(
    () => calculateTelemetry(anchor, topLift, sprayZones),
    [anchor, topLift, sprayZones]
  );

  const applyNichePreset = (preset) => {
    setActivePresetId(preset.id);
    setAnchorId(preset.anchorId);
    setTopLiftId(preset.topLiftId);
    setSprayZones((prev) =>
      prev.map((z) => {
        if (z.zoneId === 'chest') return { ...z, anchorSprays: preset.anchorSprays, topLiftSprays: 0 };
        if (z.zoneId === 'collarbone-l') return { ...z, anchorSprays: 0, topLiftSprays: 1 };
        if (z.zoneId === 'collarbone-r') return { ...z, anchorSprays: 0, topLiftSprays: 1 };
        if (z.zoneId === 'neck-l')
          return { ...z, anchorSprays: 0, topLiftSprays: Math.max(0, preset.topLiftSprays - 2) };
        return { ...z, anchorSprays: 0, topLiftSprays: 0 };
      })
    );
  };

  const toggleStatus = (id) => {
    const order = ['OWNED', 'TESTED_WIN', 'WISHLIST', 'CATALOG'];
    setFragrances((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const nextStatus = order[(order.indexOf(f.status) + 1) % order.length];
        return { ...f, status: nextStatus };
      })
    );
  };

  const incrementMaceration = (id, days) => {
    setFragrances((prev) =>
      prev.map((f) => (f.id === id ? { ...f, macerationDays: Math.max(0, f.macerationDays + days) } : f))
    );
  };

  const handleAddCustomBottle = (e) => {
    e.preventDefault();
    if (!newBottle.name.trim() || !newBottle.house.trim()) return;
    const isLift = newBottle.role === 'TOP_LIFT';
    const created = {
      id: `custom-${Date.now()}`,
      name: newBottle.name.trim(),
      house: newBottle.house.trim(),
      line: 'Custom Entry',
      status: 'OWNED',
      concentration: newBottle.concentration,
      role: newBottle.role,
      inspiredBy: newBottle.inspiredBy.trim() || 'Custom Lab Formulation',
      priceInfo: 'User Added',
      macerationDays: 0,
      skinChemistryScore: 8.5,
      notes: {
        top: [newBottle.topNote || 'Citrus'],
        heart: ['Aromatic Accord'],
        base: [newBottle.baseNote || 'Woods']
      },
      vectors: {
        freshGreen: isLift ? 7.8 : 2.5,
        citrusAquatic: isLift ? 7.5 : 2.0,
        woodyEarthy: 6.5,
        spicyResinous: isLift ? 3.5 : 7.5,
        sweetGourmand: isLift ? 3.0 : 7.2,
        leatherSmoky: isLift ? 1.5 : 5.0
      },
      bottleStyle: {
        liquidColor: isLift ? '#10B981' : '#F59E0B',
        glassTint: isLift ? '#064E3B' : '#78350F',
        capFinish: 'silver',
        shape: 'tall-modern'
      }
    };
    setFragrances((prev) => [created, ...prev]);
    setNewBottle({
      name: '',
      house: '',
      concentration: 'EDP',
      role: 'TOP_LIFT',
      inspiredBy: '',
      topNote: 'Bergamot',
      baseNote: 'Cedarwood'
    });
    setShowAddForm(false);
  };

  const filteredFragrances = useMemo(() => {
    return fragrances.filter((f) => {
      const matchesHouse =
        houseFilter === 'ALL' ||
        (houseFilter === 'DESIGNER'
          ? !['Afnan', 'Mykonos', 'House of Thêom', 'Jean Paul Gaultier', 'Lattafa'].includes(f.house)
          : f.house === houseFilter);
      const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.house.toLowerCase().includes(q) ||
        (f.inspiredBy && f.inspiredBy.toLowerCase().includes(q)) ||
        [...f.notes.top, ...f.notes.heart, ...f.notes.base].some((n) => n.toLowerCase().includes(q));
      return matchesHouse && matchesStatus && matchesSearch;
    });
  }, [fragrances, houseFilter, statusFilter, searchQuery]);

  const exportPayload = useMemo(
    () =>
      JSON.stringify(
        {
          system: 'ScentLab 3D Olfactory Studio & Layering Engine',
          exportedAt: new Date().toISOString(),
          activeBlend: {
            anchor: { id: anchor.id, name: anchor.name, house: anchor.house },
            topLift: { id: topLift.id, name: topLift.name, house: topLift.house },
            telemetry
          },
          sprayZones,
          inventoryCount: fragrances.length,
          fragrances
        },
        null,
        2
      ),
    [anchor, topLift, telemetry, sprayZones, fragrances]
  );

  const handleCopyBlueprint = () => {
    navigator.clipboard.writeText(exportPayload);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scentlab-database-v2.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status) => {
    const styles = {
      OWNED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      TESTED_WIN: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      WISHLIST: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      CATALOG: 'bg-slate-800 text-slate-400 border-slate-700'
    };
    return (
      <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${styles[status] || styles.CATALOG}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans selection:bg-cyan-500/30">
      {/* Top Precision Studio Header */}
      <header className="sticky top-0 z-30 bg-[#070B14]/90 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/40 flex items-center justify-center">
              <FlaskConical className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-white text-base sm:text-lg">ScentLab</span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-700 text-cyan-400">
                  SYS v2.4 • 3D TELEMETRY
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Base-Heavy Anchor + Top-Lift Layering Architecture
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'studio', label: '3D Studio', icon: Layers },
              { id: 'bodymap', label: 'Spray Zones', icon: User },
              { id: 'vault', label: 'Vault & Maceration', icon: Database },
              { id: 'blueprint', label: 'Schema & JSON', icon: Code2 }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-slate-800 text-white border border-slate-600/80 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* =================================================================
            VIEW 1: 3D STUDIO STAGE & LAYERING ENGINE
           ================================================================= */}
        {activeTab === 'studio' && (
          <div className="space-y-6">
            {/* Royal Niche Style Target Bar */}
            <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Royal Niche Style Target Presets (Emulation Engine)
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                  Click preset to load Anchor + Top-Lift ratio
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {NICHE_TARGET_PRESETS.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => applyNichePreset(preset)}
                      className={`text-left p-3 rounded-xl border transition ${
                        isSelected
                          ? 'bg-slate-800/90 border-cyan-500/50 shadow-md'
                          : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-white truncate">{preset.house}</span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: preset.accent }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                        {preset.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column Studio Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT PANEL: Anchor & Top-Lift Selectors */}
              <div className="lg:col-span-4 space-y-4">
                {/* Base-Heavy Anchor Selector */}
                <div className="rounded-2xl bg-[#0D1322]/90 border border-amber-500/25 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" /> 1. Base-Heavy Anchor
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{anchor.concentration}</span>
                  </div>

                  <select
                    value={anchorId}
                    onChange={(e) => {
                      setAnchorId(e.target.value);
                      setActivePresetId('custom');
                    }}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {fragrances.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.house} — {f.name} ({f.concentration})
                      </option>
                    ))}
                  </select>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {statusBadge(anchor.status)}
                    <span className="font-mono text-slate-400">
                      Skin Score: <strong className="text-white">{anchor.skinChemistryScore}/10</strong>
                    </span>
                  </div>

                  {anchor.inspiredBy && (
                    <div className="mt-2 text-[11px] text-slate-400 bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                      DNA: <span className="text-slate-200">{anchor.inspiredBy}</span>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1">
                    {anchor.notes.base.map((n) => (
                      <span
                        key={n}
                        className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-200"
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Top-Lift Selector */}
                <div className="rounded-2xl bg-[#0D1322]/90 border border-emerald-500/25 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5" /> 2. Top-Lift Layer
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{topLift.concentration}</span>
                  </div>

                  <select
                    value={topLiftId}
                    onChange={(e) => {
                      setTopLiftId(e.target.value);
                      setActivePresetId('custom');
                    }}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                  >
                    {fragrances.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.house} — {f.name} ({f.concentration})
                      </option>
                    ))}
                  </select>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {statusBadge(topLift.status)}
                    <span className="font-mono text-slate-400">
                      Skin Score: <strong className="text-emerald-300">{topLift.skinChemistryScore}/10</strong>
                    </span>
                  </div>

                  {topLift.inspiredBy && (
                    <div className="mt-2 text-[11px] text-slate-400 bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                      DNA: <span className="text-slate-200">{topLift.inspiredBy}</span>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1">
                    {topLift.notes.top.map((n) => (
                      <span
                        key={n}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-200"
                      >
                        {n}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Cloying Risk & Chemistry Guard */}
                <div
                  className={`rounded-2xl p-4 border ${
                    telemetry.cloyingRisk === 'HIGH'
                      ? 'bg-rose-950/30 border-rose-500/40'
                      : telemetry.cloyingRisk === 'MODERATE'
                      ? 'bg-amber-950/25 border-amber-500/35'
                      : 'bg-emerald-950/20 border-emerald-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono uppercase flex items-center gap-1.5 font-semibold">
                      {telemetry.cloyingRisk === 'LOW' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                      )}
                      Cloying Guard: {telemetry.cloyingRisk}
                    </span>
                    <span className="text-xs font-mono text-cyan-300">
                      Skin Match {telemetry.skinChemistryMatch}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{telemetry.cloyingMessage}</p>
                </div>
              </div>

              {/* CENTER PANEL: 3D Studio Stage + 14-Hour Decay Curve */}
              <div className="lg:col-span-5 space-y-4">
                <BottleStudioStage anchor={anchor} topLift={topLift} telemetry={telemetry} />

                <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-sky-400" /> 14-Hour Olfactory Decay & Fusion Curve
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {telemetry.totalMlAtomized} ml total
                    </span>
                  </div>
                  <LongevityCurveChart hourlyCurve={telemetry.hourlyCurve} />
                </div>
              </div>

              {/* RIGHT PANEL: 6-Axis Olfactory Vectors & Architectural Notes */}
              <div className="lg:col-span-3 space-y-4">
                <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" /> 6-Axis Scent DNA
                  </h3>

                  <div className="space-y-3">
                    {[
                      { key: 'freshGreen', label: 'Fresh / Green Fig', color: 'bg-emerald-400' },
                      { key: 'citrusAquatic', label: 'Citrus / Aquatic', color: 'bg-sky-400' },
                      { key: 'woodyEarthy', label: 'Woody / Vetiver', color: 'bg-teal-400' },
                      { key: 'spicyResinous', label: 'Spicy / Resinous', color: 'bg-amber-400' },
                      { key: 'sweetGourmand', label: 'Sweet / Gourmand', color: 'bg-orange-400' },
                      { key: 'leatherSmoky', label: 'Leather / Smoky', color: 'bg-purple-400' }
                    ].map((axis) => {
                      const val = telemetry.combinedVectors[axis.key];
                      return (
                        <div key={axis.key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-300">{axis.label}</span>
                            <span className="font-mono text-slate-400">{val}/10</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${axis.color}`}
                              style={{ width: `${val * 10}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Structural Pyramid Breakdown */}
                <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Fusion Pyramid
                  </h3>

                  <div>
                    <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1">
                      0–3h Opening Lift
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {topLift.notes.top.join(', ')}
                    </p>
                  </div>

                  <div className="border-t border-slate-800/80 pt-2.5">
                    <div className="text-[10px] font-mono uppercase text-sky-400 mb-1">
                      3–7h Heart Bridge
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {[...topLift.notes.heart.slice(0, 2), ...anchor.notes.heart.slice(0, 2)].join(', ')}
                    </p>
                  </div>

                  <div className="border-t border-slate-800/80 pt-2.5">
                    <div className="text-[10px] font-mono uppercase text-amber-400 mb-1">
                      7–14h Anchor Drydown
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {anchor.notes.base.join(', ')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================
            VIEW 2: ANATOMICAL SPRAY-ZONE BODY MAP
           ================================================================= */}
        {activeTab === 'bodymap' && (
          <AnatomicalBodyMap
            sprayZones={sprayZones}
            setSprayZones={setSprayZones}
            anchor={anchor}
            topLift={topLift}
          />
        )}

        {/* =================================================================
            VIEW 3: VAULT, MACERATION & WISH-LIST MANAGER
           ================================================================= */}
        {activeTab === 'vault' && (
          <div className="space-y-5">
            {/* Vault Controls */}
            <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {['ALL', 'Afnan', 'Mykonos', 'House of Thêom', 'Jean Paul Gaultier', 'Lattafa', 'DESIGNER'].map(
                  (house) => (
                    <button
                      key={house}
                      onClick={() => setHouseFilter(house)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition ${
                        houseFilter === house
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-slate-950/70 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {house === 'Jean Paul Gaultier' ? 'JPG' : house}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search note, DNA, bottle..."
                    className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="OWNED">Owned</option>
                  <option value="TESTED_WIN">Tested Win</option>
                  <option value="WISHLIST">Wishlist</option>
                  <option value="CATALOG">Catalog</option>
                </select>

                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Bottle
                </button>
              </div>
            </div>

            {/* Add Custom Bottle Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddCustomBottle}
                className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
              >
                <input
                  type="text"
                  required
                  placeholder="House (e.g. Afnan)"
                  value={newBottle.house}
                  onChange={(e) => setNewBottle({ ...newBottle, house: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Fragrance Name"
                  value={newBottle.name}
                  onChange={(e) => setNewBottle({ ...newBottle, name: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
                <select
                  value={newBottle.concentration}
                  onChange={(e) => setNewBottle({ ...newBottle, concentration: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="EDT">EDT</option>
                  <option value="EDP">EDP</option>
                  <option value="Extrait">Extrait</option>
                  <option value="Oil">Oil</option>
                </select>
                <select
                  value={newBottle.role}
                  onChange={(e) => setNewBottle({ ...newBottle, role: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="TOP_LIFT">Top-Lift</option>
                  <option value="ANCHOR">Base Anchor</option>
                  <option value="BRIDGE">Bridge</option>
                </select>
                <input
                  type="text"
                  placeholder="Inspired By / DNA"
                  value={newBottle.inspiredBy}
                  onChange={(e) => setNewBottle({ ...newBottle, inspiredBy: e.target.value })}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg px-3 py-2 text-xs"
                >
                  Save to Vault
                </button>
              </form>
            )}

            {/* Inventory Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFragrances.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 flex flex-col justify-between hover:border-slate-700 transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="text-[11px] font-mono text-slate-400">{item.house}</div>
                        <h3 className="text-base font-semibold text-white">{item.name}</h3>
                      </div>
                      <button
                        onClick={() => toggleStatus(item.id)}
                        title="Click to cycle status"
                        className="shrink-0"
                      >
                        {statusBadge(item.status)}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mb-3">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          item.role === 'ANCHOR'
                            ? 'bg-amber-500/15 text-amber-300'
                            : item.role === 'TOP_LIFT'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {item.role}
                      </span>
                      <span className="text-slate-400">{item.concentration}</span>
                      <span className="text-cyan-400">Skin {item.skinChemistryScore}/10</span>
                      {item.priceInfo && <span className="text-slate-500">• {item.priceInfo}</span>}
                    </div>

                    {item.inspiredBy && (
                      <div className="text-xs text-slate-300 bg-slate-950/70 px-3 py-1.5 rounded-lg border border-slate-800/80 mb-3">
                        <span className="text-slate-500 font-mono text-[10px] uppercase mr-1.5">DNA:</span>
                        {item.inspiredBy}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 mb-4">
                      {[...item.notes.top.slice(0, 3), ...item.notes.base.slice(0, 2)].map((note) => (
                        <span
                          key={note}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                        >
                          {note}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Maceration & Load to Studio Footer */}
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>{item.macerationDays}d</span>
                      <button
                        onClick={() => incrementMaceration(item.id, 15)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200"
                      >
                        +15d
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setAnchorId(item.id);
                          setActiveTab('studio');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-mono text-amber-300"
                      >
                        Set Anchor
                      </button>
                      <button
                        onClick={() => {
                          setTopLiftId(item.id);
                          setActiveTab('studio');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-mono text-emerald-300"
                      >
                        Set Lift
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================================================================
            VIEW 4: SYSTEM BLUEPRINT, TYPESCRIPT SCHEMA & JSON EXPORT
           ================================================================= */}
        {activeTab === 'blueprint' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* TypeScript Schema */}
            <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-[11px] font-mono uppercase text-cyan-400">Part 1 • Core Architecture</span>
                  <h3 className="text-base font-semibold text-white">TypeScript Data Model & Telemetry Interfaces</h3>
                </div>
                <button
                  onClick={() => {
                    localStorage.removeItem(STORAGE_KEY);
                    setFragrances(INITIAL_FRAGRANCES);
                    setSprayZones(INITIAL_SPRAY_ZONES);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset DB
                </button>
              </div>
              <pre className="flex-1 bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
                {TYPESCRIPT_BLUEPRINT}
              </pre>
            </div>

            {/* Live JSON Export */}
            <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="text-[11px] font-mono uppercase text-emerald-400">
                    PWA / Tauri Persistence Payload
                  </span>
                  <h3 className="text-base font-semibold text-white">
                    Live Database & Active Telemetry ({fragrances.length} Entities)
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyBlueprint}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-white"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Copied' : 'Copy JSON'}
                  </button>
                  <button
                    onClick={handleDownloadJson}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-xs font-mono text-cyan-300"
                  >
                    <Download className="w-3.5 h-3.5" /> Download .json
                  </button>
                </div>
              </div>
              <pre className="flex-1 max-h-[540px] bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-[11px] font-mono text-emerald-300/90 overflow-auto leading-relaxed">
                {exportPayload}
              </pre>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}