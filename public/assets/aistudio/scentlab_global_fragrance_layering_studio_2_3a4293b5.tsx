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
  Flame,
  Wind,
  Activity,
  Clock,
  Search,
  User,
  Crown,
  ArrowRight,
  Compass,
  Droplets,
  Home,
  Award,
  Eye,
  Bookmark
} from 'lucide-react';

/**
 * ============================================================================
 * 1. DETERMINISTIC DATA MODEL & TYPESCRIPT BLUEPRINT
 * ============================================================================
 */
const TYPESCRIPT_BLUEPRINT = `// ScentLab Core TypeScript Schema v3.0 — Editorial Studio & Layering Engine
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

/**
 * ============================================================================
 * 2. GLOBAL SAMPLE FRAGRANCE CATALOG (OPTIONAL PERSONAL COLLECTION)
 * ============================================================================
 */
const INITIAL_FRAGRANCES = [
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
      base: ['Madagascar Vanilla', 'Tonka Bean', 'Amber', 'Patchouli']
    },
    vectors: { freshGreen: 2.0, citrusAquatic: 3.0, woodyEarthy: 3.8, spicyResinous: 6.8, sweetGourmand: 9.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#0F172A', capFinish: 'silver', shape: 'tall-modern' }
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
      base: ['Sandalwood', 'White Musk', 'Labdanum']
    },
    vectors: { freshGreen: 8.4, citrusAquatic: 7.6, woodyEarthy: 5.8, spicyResinous: 3.6, sweetGourmand: 4.2, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#E2E8F0', glassTint: '#CBD5E1', capFinish: 'matte-white', shape: 'tall-modern' }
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
      base: ['Cedarwood', 'Crystal Moss']
    },
    vectors: { freshGreen: 9.3, citrusAquatic: 6.8, woodyEarthy: 6.6, spicyResinous: 3.0, sweetGourmand: 2.2, leatherSmoky: 0.8 },
    bottleStyle: { liquidColor: '#34D399', glassTint: '#065F46', capFinish: 'silver', shape: 'tall-modern' }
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
      base: ['Vanilla', 'Amber', 'Tonka Bean', 'Guaiac Wood']
    },
    vectors: { freshGreen: 2.2, citrusAquatic: 1.5, woodyEarthy: 4.8, spicyResinous: 7.8, sweetGourmand: 8.4, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'obsidian', shape: 'tall-modern' }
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
      base: ['Ambroxan', 'Amber', 'Vetiver', 'Leather']
    },
    vectors: { freshGreen: 5.2, citrusAquatic: 6.2, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 2.4, leatherSmoky: 4.6 },
    bottleStyle: { liquidColor: '#60A5FA', glassTint: '#1E3A8A', capFinish: 'obsidian', shape: 'tall-modern' }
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
      base: ['Clean Woods', 'White Musk', 'Oakmoss']
    },
    vectors: { freshGreen: 6.4, citrusAquatic: 9.4, woodyEarthy: 4.6, spicyResinous: 2.0, sweetGourmand: 1.2, leatherSmoky: 0.5 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'tall-modern' }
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
      base: ['Sandalwood', 'Tonka Bean']
    },
    vectors: { freshGreen: 9.6, citrusAquatic: 7.4, woodyEarthy: 6.2, spicyResinous: 3.5, sweetGourmand: 5.4, leatherSmoky: 1.0 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'flask-elixir' }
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
      base: ['Honey', 'Tonka Bean', 'Tobacco']
    },
    vectors: { freshGreen: 2.5, citrusAquatic: 1.0, woodyEarthy: 4.2, spicyResinous: 7.2, sweetGourmand: 9.6, leatherSmoky: 4.5 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'gold', shape: 'flask-elixir' }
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
      base: ['Madagascar Vanilla', 'Sandalwood']
    },
    vectors: { freshGreen: 0.8, citrusAquatic: 1.0, woodyEarthy: 6.2, spicyResinous: 8.6, sweetGourmand: 9.4, leatherSmoky: 2.8 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#78350F', capFinish: 'gold', shape: 'faceted-royal' }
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
      base: ['Vanilla', 'Tonka Bean', 'Amberwood', 'Myrrh']
    },
    vectors: { freshGreen: 0.5, citrusAquatic: 1.2, woodyEarthy: 5.5, spicyResinous: 8.8, sweetGourmand: 9.7, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#78350F', capFinish: 'gold', shape: 'architectural' }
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
      base: ['Green Fig', 'Dates', 'Ambrette', 'Amberwood']
    },
    vectors: { freshGreen: 9.4, citrusAquatic: 8.2, woodyEarthy: 5.8, spicyResinous: 4.2, sweetGourmand: 5.2, leatherSmoky: 1.2 },
    bottleStyle: { liquidColor: '#0284C7', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' }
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
      base: ['Almond', 'Tonka Bean', 'Praline', 'Ambroxan', 'Woods']
    },
    vectors: { freshGreen: 1.5, citrusAquatic: 2.2, woodyEarthy: 6.4, spicyResinous: 8.6, sweetGourmand: 8.9, leatherSmoky: 2.2 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#7C2D12', capFinish: 'copper', shape: 'architectural' }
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
      base: ['Sandalwood', 'Amber', 'Myrrh', 'Tonka Bean', 'Oak']
    },
    vectors: { freshGreen: 3.2, citrusAquatic: 7.6, woodyEarthy: 6.8, spicyResinous: 7.4, sweetGourmand: 7.8, leatherSmoky: 2.5 },
    bottleStyle: { liquidColor: '#F59E0B', glassTint: '#92400E', capFinish: 'silver', shape: 'tall-modern' }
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
      base: ['Vetiver', 'Sandalwood', 'Amber']
    },
    vectors: { freshGreen: 4.5, citrusAquatic: 1.2, woodyEarthy: 8.4, spicyResinous: 6.2, sweetGourmand: 1.8, leatherSmoky: 9.4 },
    bottleStyle: { liquidColor: '#94A3B8', glassTint: '#1E293B', capFinish: 'silver', shape: 'architectural' }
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
      base: ['Labdanum', 'Cistus', 'Patchouli', 'Vanilla']
    },
    vectors: { freshGreen: 1.8, citrusAquatic: 1.4, woodyEarthy: 7.2, spicyResinous: 8.8, sweetGourmand: 6.8, leatherSmoky: 7.6 },
    bottleStyle: { liquidColor: '#B45309', glassTint: '#291509', capFinish: 'obsidian', shape: 'tall-modern' }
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
      base: ['Chinese Black Tea', 'Ambroxan', 'Guaiac Wood']
    },
    vectors: { freshGreen: 7.8, citrusAquatic: 9.4, woodyEarthy: 6.2, spicyResinous: 4.8, sweetGourmand: 2.4, leatherSmoky: 1.8 },
    bottleStyle: { liquidColor: '#38BDF8', glassTint: '#0C4A6E', capFinish: 'silver', shape: 'architectural' }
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
      base: ['Dry Woods', 'Ambergris', 'Vetiver', 'Musk']
    },
    vectors: { freshGreen: 7.2, citrusAquatic: 8.5, woodyEarthy: 7.8, spicyResinous: 4.0, sweetGourmand: 2.6, leatherSmoky: 4.4 },
    bottleStyle: { liquidColor: '#10B981', glassTint: '#064E3B', capFinish: 'obsidian', shape: 'architectural' }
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
      base: ['Praline', 'Musk', 'Ambroxan', 'Guaiac Wood']
    },
    vectors: { freshGreen: 1.4, citrusAquatic: 2.0, woodyEarthy: 6.2, spicyResinous: 8.5, sweetGourmand: 8.8, leatherSmoky: 2.0 },
    bottleStyle: { liquidColor: '#D97706', glassTint: '#451A03', capFinish: 'copper', shape: 'architectural' }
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
      base: ['Roasted Vanilla', 'Peru Balsam', 'Cashmeran']
    },
    vectors: { freshGreen: 1.0, citrusAquatic: 0.8, woodyEarthy: 8.2, spicyResinous: 7.8, sweetGourmand: 8.0, leatherSmoky: 8.6 },
    bottleStyle: { liquidColor: '#9A3412', glassTint: '#431407', capFinish: 'obsidian', shape: 'architectural' }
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
      base: ['Ambroxan', 'Patchouli', 'Musk']
    },
    vectors: { freshGreen: 7.4, citrusAquatic: 7.2, woodyEarthy: 8.8, spicyResinous: 3.5, sweetGourmand: 1.4, leatherSmoky: 2.6 },
    bottleStyle: { liquidColor: '#64748B', glassTint: '#1E293B', capFinish: 'obsidian', shape: 'tall-modern' }
  }
];

/**
 * ============================================================================
 * 3. OPTIONAL STARTER LAYERING RECIPES (UNIVERSAL OLFACTORY CONTRAST)
 * ============================================================================
 */
const LAYERING_PRESETS = [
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
    notes: 'Iced mint, violet leaf & pineapple lift warm vanilla-spice density for balanced indoor/outdoor wear.'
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
    notes: 'Warm cardamom & chestnut balanced by bright mint and pineapple so indoor heat stays effortless.'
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
    notes: 'Sharp green kiwi, rosemary & cedarwood create structural contrast against a sweet amber-vanilla foundation.'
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
    notes: 'Dry ambroxan and bergamot give crisp projection without heavy sweetness.'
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
    notes: 'Light, refreshing daytime pairing built around green botanicals and cool marine citrus.'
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
    notes: 'High-contrast pairing pitting dry violet-leather against vibrant green fig, mint, and watery coconut.'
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
    notes: 'Spiced bourbon vanilla & praline ventilated by sparkling citron, ginger, and black tea.'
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
    notes: 'Clean blood-orange vetiver foundation paired with bright pineapple, grapefruit, and smoky birch.'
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
    notes: 'Dense cardamom, leather, and labdanum offset by bright blackcurrant, citron, and green fig.'
  }
];

const NICHE_HOUSES_MATRIX = [
  {
    id: 'pdm',
    house: 'Parfums de Marly',
    dnaSignature: 'Balanced contrast: either crisp green apple, kiwi, or vetiver freshness (Greenley / Sedley) or warm cardamom-vanilla spice lifted by mint and citrus (Layton / Althaïr).',
    sampleRecipeLabel: 'Warm Vanilla-Spice Anchor (2) + Iced Mint & Pineapple Lift (3)',
    extraitRecipeLabel: 'Spiced Vanilla-Praline Base (1–2) + Citron, Ginger & Tea Lift (3)',
    contrastRule: 'Anchor warm spice/vanilla low on the chest; project bright mint, citrus, or green fruit from the upper neck.'
  },
  {
    id: 'creed',
    house: 'Creed',
    dnaSignature: 'Transparent, luminous citrus, pineapple, birch, and vetiver clarity with dry ambergris depth and zero heavy gourmand syrup.',
    sampleRecipeLabel: 'Aromatic Ambroxan & Bergamot (2–3) + Crisp Mint/Citrus Lift (3)',
    extraitRecipeLabel: 'Dry Vetiver & Blood Orange (2) + Pineapple, Birch & Citrus Lift (3)',
    contrastRule: 'Keep sweetness restrained; prioritize dry woods, vetiver, birch, and sparkling citrus diffusion.'
  },
  {
    id: 'nishane',
    house: 'Nishane',
    dnaSignature: 'High-concentration structural density with multi-stage evolution—spiced resins, woods, and botanical openings with long wear.',
    sampleRecipeLabel: 'Spiced Cardamom-Chestnut Base (2) + Green Kiwi/Mint Lift (3)',
    extraitRecipeLabel: 'Cardamom, Leather & Labdanum (1) + Blackcurrant, Citron & Green Fig (3)',
    contrastRule: 'Use a restrained 1:2 or 1:3 anchor-to-lift ratio so rich resins never overwhelm nearby air.'
  },
  {
    id: 'crivelli',
    house: 'Maison Crivelli',
    dnaSignature: 'Deliberate olfactory friction: colliding dark leather, smoke, or deep woods against electric green fig, tropical fruit, or mint.',
    sampleRecipeLabel: 'Sweet-Spiced Amber Anchor (2) + Sharp Green Kiwi & Moss (3)',
    extraitRecipeLabel: 'Dry Violet-Leather Anchor (1) + Green Fig, Mint & Coconut Lift (3)',
    contrastRule: 'Lean into contrast rather than uniformity—let cool green/fruit top notes cut through dense bases.'
  }
];

/**
 * ============================================================================
 * 3. PROVEN LAYERING PRESETS (OWNED 6 COMBOS + ROYAL WISHLIST TARGETS)
 * ============================================================================
 */
const LAYERING_PRESETS = [
  // --- OWNED SHELF READY (6 PROVEN COMBOS) ---
  {
    id: 'city-winter-powerhouse',
    title: 'City Winter Powerhouse',
    nicheTarget: 'PDM Layton / Creed Aventus × Ultra Male',
    tier: 'OWNED_READY',
    anchorId: 'afnan-9pm',
    topLiftId: 'boss-bottled-unlimited',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.5,
    longevityLabel: '9–11 hrs',
    sillageProfile: 'Heavy & Crisp-Sweet Trail',
    notes: 'Iced mint, violet leaf & pineapple from white Boss Bottled Unlimited slice cleanly through warm 9 PM vanilla-apple density in cold air.'
  },
  {
    id: 'elegant-niche-balance',
    title: 'Elegant Niche Balance',
    nicheTarget: 'Parfums de Marly Layton / SWY Only',
    tier: 'OWNED_READY',
    anchorId: 'la-rive-heroic-man',
    topLiftId: 'boss-bottled-unlimited',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 7.0,
    longevityLabel: '6–8 hrs',
    sillageProfile: 'Warm-Spiced & Mint-Lifted',
    notes: 'Cardamom, chestnut & vanilla warmth ventilated by iced mint and pineapple—refined indoors and in boutiques.'
  },
  {
    id: 'green-woody-contrast',
    title: 'Green-Woody Contrast',
    nicheTarget: 'PDM Layton Exclusif / Nishane Ani',
    tier: 'OWNED_READY',
    anchorId: 'afnan-9pm',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.0,
    longevityLabel: '8–10 hrs',
    sillageProfile: 'Rich Green Cedar & Vanilla',
    notes: 'Crisp green kiwi, rosemary & cedarwood give Afnan 9 PM a mature, woody niche tension.'
  },
  {
    id: 'sharp-modern-allrounder',
    title: 'Sharp Modern Allrounder',
    nicheTarget: 'Dior Sauvage × Bleu de Chanel / Percival',
    tier: 'OWNED_READY',
    anchorId: 'la-rive-extreme-story',
    topLiftId: 'coach-green',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 7.0,
    longevityLabel: '6–8 hrs',
    sillageProfile: 'Crisp Ambroxan & Green Wood',
    notes: 'Ambroxan & spicy bergamot boost Coach Green’s outdoor projection while staying clean and non-sweet.'
  },
  {
    id: 'signature-green-fresh',
    title: 'Signature Green Fresh',
    nicheTarget: 'Parfums de Marly Greenley',
    tier: 'OWNED_READY',
    anchorId: 'coach-green',
    topLiftId: 'la-rive-aqua',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 6.0,
    longevityLabel: '5–7 hrs',
    sillageProfile: 'Airy Green Kiwi & Marine Citrus',
    notes: 'Proven daily green-aquatic signature pairing crisp kiwi/moss with cool marine citrus lift.'
  },
  {
    id: 'crisp-aventus-cologne',
    title: 'Crisp Aventus Cologne Style',
    nicheTarget: 'Creed Aventus Cologne / Roja Elysium',
    tier: 'OWNED_READY',
    anchorId: 'la-rive-extreme-story',
    topLiftId: 'boss-bottled-unlimited',
    anchorSprays: 3,
    topLiftSprays: 3,
    projectionScore: 6.5,
    longevityLabel: '5–7 hrs',
    sillageProfile: 'Transparent Mint, Pineapple & Pepper',
    notes: 'Zero heavy gourmand syrup—ultra-clean aromatic freshness for high-movement indoor days.'
  },

  // --- ROYAL NICHE UPGRADE PATHS (WISHLIST ACQUISITIONS) ---
  {
    id: 'crivelli-friction-target',
    title: 'Maison Crivelli Friction Target',
    nicheTarget: 'Maison Crivelli (Oud Maracujá / Cuir Infrarouge)',
    tier: 'WISHLIST_UPGRADE',
    anchorId: 'afnan-rare-carbon',
    topLiftId: 'jpg-paradise-garden',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.2,
    longevityLabel: '10–13 hrs',
    sillageProfile: 'Sharp Leather vs. Green Fig Tension',
    notes: 'Dry violet-leather anchor pierced by vibrant green fig, mint & watery coconut lift.'
  },
  {
    id: 'pdm-althair-royal',
    title: 'PDM Althaïr Extrait Target',
    nicheTarget: 'Parfums de Marly Althaïr × LV Imagination',
    tier: 'WISHLIST_UPGRADE',
    anchorId: 'afnan-historic-sahara',
    topLiftId: 'mykonos-inception',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.0,
    longevityLabel: '11–14 hrs',
    sillageProfile: 'Spiced Bourbon Praline & Black Tea',
    notes: 'Spiced cinnamon-vanilla Extrait ventilated with sparkling citron, ginger & Chinese black tea.'
  },
  {
    id: 'creed-elysium-target',
    title: 'Creed / Elysium Extrait Target',
    nicheTarget: 'Creed Aventus × Roja Elysium',
    tier: 'WISHLIST_UPGRADE',
    anchorId: 'lagerfeld-bois-vetiver',
    topLiftId: 'mykonos-glitch',
    anchorSprays: 2,
    topLiftSprays: 3,
    projectionScore: 8.4,
    longevityLabel: '8–10 hrs',
    sillageProfile: 'Dry Vetiver, Birch & Crisp Pineapple',
    notes: 'Dry blood-orange vetiver foundation carrying smoky birch, grapefruit and pineapple Extrait.'
  },
  {
    id: 'nishane-extrait-target',
    title: 'Nishane Extrait Density Target',
    nicheTarget: 'Nishane Hacivat / Ani Extrait Architecture',
    tier: 'WISHLIST_UPGRADE',
    anchorId: 'afnan-9pm-elixir',
    topLiftId: 'afnan-rare-reef',
    anchorSprays: 1,
    topLiftSprays: 3,
    projectionScore: 9.3,
    longevityLabel: '12–14 hrs',
    sillageProfile: 'Resinous Leather & Green Fig-Blackcurrant',
    notes: 'High-concentration cardamom-labdanum Extrait topped with expressive green fig & citron Extrait.'
  }
];

const NICHE_HOUSES_MATRIX = [
  {
    id: 'crivelli',
    house: 'Maison Crivelli',
    dnaSignature: 'High-friction olfactory contrast: dark leather, smoky oud or dry woods collided against electric green fig, passionfruit or mint.',
    ownedEmulationId: 'green-woody-contrast',
    ownedComboLabel: 'Afnan 9 PM (1–2) + Coach Green (3)',
    wishlistUpgradeId: 'crivelli-friction-target',
    wishlistComboLabel: 'Afnan Rare Carbon (1) + JPG Paradise Garden (3) or Afnan Rare Reef (3)',
    contrastRule: 'Never exceed 2 sprays on the dark anchor; let green/fruit notes project from upper neck.'
  },
  {
    id: 'pdm',
    house: 'Parfums de Marly',
    dnaSignature: 'Royal dual-axis balance: either crisp green apple/kiwi/vetiver freshness (Greenley/Sedley) or spiced cardamom-vanilla warmth lifted by mint/citrus (Layton/Althaïr).',
    ownedEmulationId: 'city-winter-powerhouse',
    ownedComboLabel: 'Afnan 9 PM or Heroic Man (2) + Boss Bottled Unlimited (3)',
    wishlistUpgradeId: 'pdm-althair-royal',
    wishlistComboLabel: 'Afnan Historic Sahara or Mykonos On The Rocks (1–2) + Mykonos Inception (3)',
    contrastRule: 'Pair warm cinnamon/vanilla bases with iced mint, green kiwi or sparkling grapefruit lifts.'
  },
  {
    id: 'creed',
    house: 'Creed',
    dnaSignature: 'Airy, transparent citrus-pineapple-birch-vetiver clarity with crisp ambergris lift and zero heavy gourmand syrup.',
    ownedEmulationId: 'crisp-aventus-cologne',
    ownedComboLabel: 'La Rive Extreme Story (3) + Boss Bottled Unlimited (3)',
    wishlistUpgradeId: 'creed-elysium-target',
    wishlistComboLabel: 'Karl Lagerfeld Bois de Vétiver (2) + Mykonos Glitch or Sorrento (3)',
    contrastRule: 'Eliminate heavy tonka/praline anchors; rely on dry vetiver, ambroxan, birch and citrus.'
  },
  {
    id: 'nishane',
    house: 'Nishane',
    dnaSignature: 'Extrait-grade structural density with evolving 12-hour drydowns—spiced resins, smoky woods and bright botanical openings.',
    ownedEmulationId: 'elegant-niche-balance',
    ownedComboLabel: 'La Rive Heroic Man (2) + Coach Green or Unlimited (3)',
    wishlistUpgradeId: 'nishane-extrait-target',
    wishlistComboLabel: 'Afnan 9 PM Elixir or Mykonos Bonfire Vanilla (1) + Afnan Rare Reef (3)',
    contrastRule: 'Strict 1:3 Anchor-to-Lift ratio when deploying Extrait concentrations.'
  }
];

const INITIAL_SPRAY_ZONES = [
  { zoneId: 'chest', label: 'Center Chest (Thermal Core)', region: 'CORE', x: 150, y: 158, anchorSprays: 2, topLiftSprays: 0 },
  { zoneId: 'collarbone-l', label: 'Left Collarbone', region: 'CORE', x: 112, y: 114, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'collarbone-r', label: 'Right Collarbone', region: 'CORE', x: 188, y: 114, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-l', label: 'Left Side of Neck', region: 'UPPER', x: 128, y: 80, anchorSprays: 0, topLiftSprays: 1 },
  { zoneId: 'neck-r', label: 'Right Side of Neck', region: 'UPPER', x: 172, y: 80, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'nape', label: 'Nape of Neck (Sillage Trail)', region: 'UPPER', x: 150, y: 50, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-l', label: 'Left Wrist (Pulse)', region: 'PULSE', x: 52, y: 246, anchorSprays: 0, topLiftSprays: 0 },
  { zoneId: 'wrist-r', label: 'Right Wrist (Pulse)', region: 'PULSE', x: 248, y: 246, anchorSprays: 0, topLiftSprays: 0 }
];

const CONCENTRATION_MULTIPLIER = {
  EDT: 0.88,
  EDP: 1.05,
  Extrait: 1.28,
  Oil: 1.38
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

  const aMult = CONCENTRATION_MULTIPLIER[anchor.concentration] * (1 + Math.min(anchor.macerationDays, 120) / 700);
  const tMult = CONCENTRATION_MULTIPLIER[topLift.concentration] * (1 + Math.min(topLift.macerationDays, 120) / 700);

  const aWeight = effAnchorSprays * aMult;
  const tWeight = effTopSprays * tMult;
  const totalWeight = aWeight + tWeight;

  const keys = ['freshGreen', 'citrusAquatic', 'woodyEarthy', 'spicyResinous', 'sweetGourmand', 'leatherSmoky'];
  const combinedVectors = {};

  keys.forEach((k) => {
    const raw = (anchor.vectors[k] * aWeight + topLift.vectors[k] * tWeight) / totalWeight;
    combinedVectors[k] = Number(Math.min(10, raw * 1.12).toFixed(1));
  });

  // Tension Score: structural contrast between Fresh/Green/Citrus and Woody/Spicy/Leather
  const brightAxis = (combinedVectors.freshGreen + combinedVectors.citrusAquatic) / 2;
  const darkAxis = (combinedVectors.woodyEarthy + combinedVectors.spicyResinous + combinedVectors.leatherSmoky) / 3;
  const balanceFactor = 1 - Math.abs(brightAxis - darkAxis) / 10;
  const magnitudeFactor = (brightAxis + darkAxis) / 20;
  const tensionScore = Math.round(Math.min(99, Math.max(22, balanceFactor * magnitudeFactor * 148)));

  // Cloying Guard & Thermal Zone Check
  const sweetLoad = (anchor.vectors.sweetGourmand * aWeight + topLift.vectors.sweetGourmand * tWeight) / 2.2;
  const upperNeckAnchor = sprayZones
    .filter((z) => z.region === 'UPPER')
    .reduce((sum, z) => sum + z.anchorSprays, 0);

  let cloyingRisk = 'LOW';
  let cloyingMessage = 'Balanced contrast & breathable air. Fresh lift prevents indoor heat fatigue.';
  if (sweetLoad > 17.5 || (anchor.concentration === 'Extrait' && totalAnchorSprays >= 3) || upperNeckAnchor >= 2) {
    cloyingRisk = 'HIGH';
    cloyingMessage =
      upperNeckAnchor >= 2
        ? 'Thermal Alert: Heavy anchor placed too high on neck. Relocate anchor sprays to center chest.'
        : 'High gourmand/extrait load. Reduce Anchor to 1–2 sprays or boost crisp mint/green Top-Lift.';
  } else if (sweetLoad > 11.5 || totalAnchorSprays >= 3) {
    cloyingRisk = 'MODERATE';
    cloyingMessage = 'Rich cold-weather density. Ideal outdoors; keep chest sprays covered inside warm shops.';
  }

  const skinMatchRaw =
    ((anchor.skinChemistryScore * aWeight + topLift.skinChemistryScore * tWeight) / totalWeight) * 10;
  const skinChemistryMatch = Math.round(Math.min(99, skinMatchRaw));

  const projectionScore = Number(
    Math.min(9.8, 4.5 + aMult * 1.65 + tMult * 1.25 + (totalAnchorSprays + totalTopSprays) * 0.22).toFixed(1)
  );
  const estimatedLongevityHours = Number(
    Math.min(15.0, 5.4 + aMult * 2.7 + tMult * 1.35 + (totalAnchorSprays + totalTopSprays) * 0.24).toFixed(1)
  );
  const sillageRadiusMeters = Number(
    Math.min(3.4, 0.85 + (aWeight * 0.27 + tWeight * 0.33)).toFixed(1)
  );
  const totalMlAtomized = Number(((totalAnchorSprays + totalTopSprays) * 0.1).toFixed(2));

  const hourlyCurve = Array.from({ length: 15 }, (_, hour) => {
    const topDecay = Math.min(100, Math.round(92 * tMult * Math.exp(-0.21 * hour) * (0.75 + effTopSprays * 0.12)));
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
      totalProjection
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
    hourlyCurve
  };
}

/**
 * ============================================================================
 * 5. INTERACTIVE 3D/CANVAS BOTTLE STUDIO STAGE
 * ============================================================================
 */
function BottleStudioStage({ anchor, topLift, telemetry, compact = false }) {
  const canvasRef = useRef(null);
  const [rotation, setRotation] = useState({ yaw: 0.24, pitch: 0.1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const [studioLight, setStudioLight] = useState('cyan');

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
      copper: ['#FED7AA', '#C2410C', '#431407'],
      'matte-white': ['#FFFFFF', '#E2E8F0', '#94A3B8']
    };

    const drawBottle = (cx, cy, scale, frag, roleLabel, phaseOffset) => {
      const yawOffset = Math.sin(rotation.yaw + phaseOffset) * 16;
      const pitchSquash = 1 - Math.abs(rotation.pitch) * 0.16;

      const w = (frag.bottleStyle.shape === 'flask-elixir' ? 78 : frag.bottleStyle.shape === 'faceted-royal' ? 84 : 74) * scale;
      const h = (frag.bottleStyle.shape === 'tall-modern' ? 142 : 128) * scale * pitchSquash;
      const bx = cx - w / 2 + yawOffset * 0.4;
      const by = cy - h / 2;

      ctx.save();

      // Floor aura
      const auraGrad = ctx.createRadialGradient(
        cx + yawOffset * 0.4,
        by + h + 16,
        4,
        cx + yawOffset * 0.4,
        by + h + 16,
        w * 1.15
      );
      auraGrad.addColorStop(0, frag.bottleStyle.liquidColor + '55');
      auraGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(cx + yawOffset * 0.4, by + h + 16, w * 1.05, 18 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bottle Body
      const radius =
        frag.bottleStyle.shape === 'flask-elixir'
          ? 24 * scale
          : frag.bottleStyle.shape === 'faceted-royal'
          ? 14 * scale
          : 10 * scale;

      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, radius);

      const isMatteWhite = frag.bottleStyle.capFinish === 'matte-white';
      const glassGrad = ctx.createLinearGradient(bx, by, bx + w, by + h);
      if (isMatteWhite) {
        glassGrad.addColorStop(0, 'rgba(248, 250, 252, 0.92)');
        glassGrad.addColorStop(0.55, 'rgba(226, 232, 240, 0.85)');
        glassGrad.addColorStop(1, 'rgba(148, 163, 184, 0.88)');
      } else {
        glassGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
        glassGrad.addColorStop(0.35, frag.bottleStyle.glassTint + '66');
        glassGrad.addColorStop(0.85, frag.bottleStyle.glassTint + 'AA');
        glassGrad.addColorStop(1, 'rgba(255,255,255,0.18)');
      }

      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = isMatteWhite ? 'rgba(255, 255, 255, 0.7)' : 'rgba(226, 232, 240, 0.35)';
      ctx.stroke();

      // Liquid chamber (for translucent glass)
      if (!isMatteWhite) {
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

        // Animated meniscus wave
        ctx.beginPath();
        ctx.moveTo(lx, ly + 4);
        for (let x = 0; x <= lw; x += 6) {
          const wy = ly + 3 + Math.sin(time * 2.2 + x * 0.08 + phaseOffset) * 2.1;
          ctx.lineTo(lx + x, wy);
        }
        ctx.lineTo(lx + lw, ly + 14);
        ctx.lineTo(lx, ly + 14);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fill();
        ctx.restore();
      }

      // Specular glass highlight
      ctx.beginPath();
      ctx.roundRect(bx + 7 * scale + yawOffset * 0.15, by + 10 * scale, 6 * scale, h - 20 * scale, 4);
      ctx.fillStyle = isMatteWhite ? 'rgba(255,255,255,0.55)' : 'rgba(255, 255, 255, 0.18)';
      ctx.fill();

      // Collar & Cap
      const collarW = 24 * scale;
      const collarH = 10 * scale;
      const capW = frag.bottleStyle.shape === 'architectural' ? 42 * scale : 32 * scale;
      const capH = 28 * scale;
      const cStops = capColors[frag.bottleStyle.capFinish] || capColors.silver;

      const capGrad = ctx.createLinearGradient(cx - capW / 2, by - capH, cx + capW / 2, by);
      capGrad.addColorStop(0, cStops[0]);
      capGrad.addColorStop(0.5, cStops[1]);
      capGrad.addColorStop(1, cStops[2]);

      ctx.fillStyle = capGrad;
      ctx.fillRect(cx - collarW / 2 + yawOffset * 0.4, by - collarH, collarW, collarH);

      ctx.beginPath();
      ctx.roundRect(cx - capW / 2 + yawOffset * 0.4, by - collarH - capH, capW, capH, 5 * scale);
      ctx.fillStyle = capGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Label Plate
      const plateW = w * 0.78;
      const plateH = h * 0.44;
      const px = bx + (w - plateW) / 2;
      const py = by + h * 0.33;
      ctx.fillStyle = isMatteWhite ? 'rgba(15, 23, 42, 0.92)' : 'rgba(7, 11, 20, 0.85)';
      ctx.beginPath();
      ctx.roundRect(px, py, plateW, plateH, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 ${Math.max(8, Math.round(8.2 * scale))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(frag.house.toUpperCase().slice(0, 14), px + plateW / 2, py + 14 * scale);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 ${Math.max(9, Math.round(9.8 * scale))}px ui-sans-serif, system-ui, sans-serif`;
      const shortName = frag.name.length > 14 ? frag.name.slice(0, 13) + '…' : frag.name;
      ctx.fillText(shortName, px + plateW / 2, py + 29 * scale);

      ctx.fillStyle = frag.status === 'OWNED' ? '#34D399' : '#FBBF24';
      ctx.fillStyle = frag.inUserCollection ? '#34D399' : '#38BDF8';
      ctx.font = `600 ${Math.max(7, Math.round(7.8 * scale))}px ui-monospace, monospace`;
      ctx.fillText(`${frag.concentration} • ${frag.inUserCollection ? 'IN COLLECTION' : 'CATALOG'}`, px + plateW / 2, py + 43 * scale);

      // Role Label under bottle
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

      const bgGlowColor =
        studioLight === 'cyan'
          ? 'rgba(14, 165, 233, 0.15)'
          : studioLight === 'amber'
          ? 'rgba(245, 158, 11, 0.15)'
          : 'rgba(16, 185, 129, 0.13)';

      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height * 0.46,
        20,
        width / 2,
        height * 0.46,
        Math.max(width, height) * 0.62
      );
      bgGrad.addColorStop(0, bgGlowColor);
      bgGrad.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Studio perspective floor lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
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
        ctx.moveTo(width * 0.1, y);
        ctx.lineTo(width * 0.9, y);
        ctx.stroke();
      }

      // Orbiting scent note pills
      const allNotes = [...topLift.notes.top.slice(0, 2), ...anchor.notes.base.slice(0, 2)];
      allNotes.forEach((note, idx) => {
        const angle = time * 0.42 + (idx * Math.PI) / 2 + rotation.yaw;
        const rx = width * 0.35;
        const ry = height * 0.24;
        const px = width / 2 + Math.cos(angle) * rx;
        const py = height * 0.44 + Math.sin(angle) * ry;

        ctx.save();
        ctx.fillStyle = 'rgba(13, 19, 34, 0.84)';
        ctx.strokeStyle = idx < 2 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = 1;
        ctx.font = '500 10px ui-sans-serif, system-ui, sans-serif';
        const textW = ctx.measureText(note).width + 18;
        ctx.beginPath();
        ctx.roundRect(px - textW / 2, py - 11, textW, 22, 11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.fillText(note, px, py + 3.5);
        ctx.restore();
      });

      // Fusion energy bridge arc
      const leftX = width * 0.34;
      const rightX = width * 0.66;
      const centerY = height * 0.48;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX, centerY);
      ctx.quadraticCurveTo(width / 2, centerY - 54 - Math.sin(time * 2) * 8, rightX, centerY);
      const bridgeGrad = ctx.createLinearGradient(leftX, centerY, rightX, centerY);
      bridgeGrad.addColorStop(0, '#F59E0B99');
      bridgeGrad.addColorStop(0.5, '#38BDF8CC');
      bridgeGrad.addColorStop(1, '#10B98199');
      ctx.strokeStyle = bridgeGrad;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -time * 18;
      ctx.stroke();
      ctx.restore();

      const scale = Math.min(1.12, Math.max(0.78, width / 540));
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
    <div
      className={`relative w-full ${
        compact ? 'h-[360px] sm:h-[400px]' : 'h-[380px] sm:h-[430px]'
      } rounded-2xl bg-[#060911] border border-slate-800/80 overflow-hidden select-none shadow-2xl`}
    >
      {/* Top Studio HUD */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 border border-slate-800/90 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono tracking-wider text-slate-300 uppercase">
            3D Stage • Drag to Orbit
          </span>
        </div>

        <div className="flex items-center gap-1 pointer-events-auto bg-slate-950/80 border border-slate-800/90 rounded-full p-1 backdrop-blur-md">
          {['cyan', 'amber', 'emerald'].map((mode) => (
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

      {/* Bottom Live Telemetry Strip */}
      <div className="absolute bottom-3 left-3 right-3 z-10 grid grid-cols-3 gap-2 pointer-events-none">
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Projection / Tension</div>
          <div className="text-xs sm:text-sm font-semibold text-cyan-400">
            {telemetry.projectionScore}/10 • {telemetry.tensionScore}%
          </div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Longevity</div>
          <div className="text-xs sm:text-sm font-semibold text-emerald-400">
            {telemetry.estimatedLongevityHours} hrs
          </div>
        </div>
        <div className="px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800/80 backdrop-blur-md">
          <div className="text-[10px] font-mono text-slate-400 uppercase">Sillage Radius</div>
          <div className="text-xs sm:text-sm font-semibold text-amber-400">
            {telemetry.sillageRadiusMeters} m trail
          </div>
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
  const h = 148;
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

        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="4 3"
          points={toPoints('anchorIntensity')}
        />
        <polyline fill="none" stroke="#10B981" strokeWidth="2" points={toPoints('topLiftIntensity')} />
        <polyline fill="none" stroke="#38BDF8" strokeWidth="2.5" points={toPoints('totalProjection')} />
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
 * 7. ANATOMICAL SPRAY-ZONE BODY MAP
 * ============================================================================
 */
function AnatomicalBodyMap({ sprayZones, setSprayZones, anchor, topLift, telemetry }) {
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
      <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col items-center justify-center relative">
        <div className="w-full flex items-center justify-between mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Anatomical Spray-Zone Silhouette
          </span>
          <button
            onClick={() => setSprayZones(INITIAL_SPRAY_ZONES)}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Zones
          </button>
        </div>

        <svg viewBox="0 0 300 310" className="w-full max-w-[320px] h-auto">
          <defs>
            <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.16)" />
              <stop offset="100%" stopColor="rgba(15, 23, 42, 0.35)" />
            </linearGradient>
          </defs>

          <ellipse cx="150" cy="34" rx="22" ry="26" fill="url(#bodyGrad)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
          <path
            d="M136,58 L134,88 L90,104 L62,155 L42,248 L64,254 L86,172 L96,285 L204,285 L214,172 L236,254 L258,248 L238,155 L210,104 L166,88 L164,58 Z"
            fill="url(#bodyGrad)"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          <line x1="150" y1="88" x2="150" y2="270" stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
          <path d="M98,112 Q150,126 202,112" fill="none" stroke="rgba(148,163,184,0.18)" />

          {sprayZones.map((zone) => {
            const total = zone.anchorSprays + zone.topLiftSprays;
            const isSelected = zone.zoneId === selectedZoneId;
            return (
              <g key={zone.zoneId} onClick={() => setSelectedZoneId(zone.zoneId)} className="cursor-pointer">
                {total > 0 && (
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={14 + total * 5}
                    fill={zone.anchorSprays > 0 ? 'rgba(245, 158, 11, 0.24)' : 'rgba(16, 185, 129, 0.24)'}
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
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/60 border border-amber-400" /> Anchor (Chest/Core)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/60 border border-emerald-400" /> Top-Lift (Neck/Collar)
          </span>
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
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

          <div
            className={`mt-4 p-3 rounded-xl border text-xs ${
              telemetry.cloyingRisk === 'HIGH'
                ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-300'
            }`}
          >
            <strong className="font-mono uppercase text-cyan-400 mr-1.5">Thermal Rule:</strong>
            {telemetry.cloyingMessage}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
            Active Spray Distribution Matrix ({telemetry.totalMlAtomized} ml atomized)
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
 * 8. MAIN SCENTLAB APPLICATION (EDITORIAL LANDING + SMOOTHLY FLOWING TABS)
 * ============================================================================
 */
export default function App() {
  const STORAGE_KEY = 'scentlab_global_studio_v4';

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
      // Fallback to global sample catalog
    }
    return INITIAL_FRAGRANCES;
  });

  // Top-level experience state: 'landing' or 'workspace'
  const [viewMode, setViewMode] = useState('landing');
  const [activeTab, setActiveTab] = useState('studio'); // 'studio' | 'bodymap' | 'vault' | 'niche' | 'blueprint'
  const [tabTransitionKey, setTabTransitionKey] = useState(0);

  // Studio Blend State
  const [anchorId, setAnchorId] = useState('afnan-9pm');
  const [topLiftId, setTopLiftId] = useState('boss-bottled-unlimited');
  const [activePresetId, setActivePresetId] = useState('mint-vanilla-contrast');
  const [filterToCollection, setFilterToCollection] = useState(false);
  const [sprayZones, setSprayZones] = useState(INITIAL_SPRAY_ZONES);

  // Collection & Catalog Filters (default 'ALL' so personal collection is 100% optional)
  const [vaultTab, setVaultTab] = useState('ALL'); // 'ALL' | 'COLLECTION'
  const [houseFilter, setHouseFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Custom Bottle Modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBottle, setNewBottle] = useState({
    name: '',
    house: '',
    inUserCollection: true,
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: '',
    topNote: 'Bergamot',
    baseNote: 'Cedarwood'
  });

  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ fragrances }));
    } catch (e) {
      // Ignore storage errors
    }
  }, [fragrances]);

  const userCollection = useMemo(() => fragrances.filter((f) => f.inUserCollection), [fragrances]);

  const selectorPool = useMemo(() => {
    if (filterToCollection && userCollection.length > 0) {
      return userCollection;
    }
    return fragrances;
  }, [filterToCollection, userCollection, fragrances]);

  const anchor = useMemo(
    () => fragrances.find((f) => f.id === anchorId) || fragrances[0],
    [fragrances, anchorId]
  );

  const topLift = useMemo(
    () => fragrances.find((f) => f.id === topLiftId) || fragrances[1] || fragrances[0],
    [fragrances, topLiftId]
  );

  const telemetry = useMemo(
    () => calculateTelemetry(anchor, topLift, sprayZones),
    [anchor, topLift, sprayZones]
  );

  const navigateToTab = (tabId) => {
    setViewMode('workspace');
    setActiveTab(tabId);
    setTabTransitionKey((k) => k + 1);
  };

  const applyPreset = (preset, enterStudio = false) => {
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
    if (enterStudio) {
      navigateToTab('studio');
    }
  };

  const toggleCollectionStatus = (id) => {
    setFragrances((prev) =>
      prev.map((f) => (f.id === id ? { ...f, inUserCollection: !f.inUserCollection } : f))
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
      inUserCollection: Boolean(newBottle.inUserCollection),
      concentration: newBottle.concentration,
      role: newBottle.role,
      inspiredBy: newBottle.inspiredBy.trim() || 'Custom Olfactory Profile',
      priceTag: newBottle.inUserCollection ? 'My Collection' : 'Global Catalog',
      macerationDays: 0,
      macerationTargetDays: 45,
      skinChemistryScore: 8.6,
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
    setAnchorId(created.role === 'ANCHOR' ? created.id : anchorId);
    setTopLiftId(created.role === 'TOP_LIFT' ? created.id : topLiftId);
    setNewBottle({
      name: '',
      house: '',
      inUserCollection: true,
      concentration: 'EDP',
      role: 'TOP_LIFT',
      inspiredBy: '',
      topNote: 'Bergamot',
      baseNote: 'Cedarwood'
    });
    setShowAddForm(false);
  };

  const filteredVaultFragrances = useMemo(() => {
    return fragrances.filter((f) => {
      const matchesStatus = vaultTab === 'ALL' || f.inUserCollection;
      const matchesHouse =
        houseFilter === 'ALL' ||
        (houseFilter === 'DESIGNER_HOUSE'
          ? !['Afnan', 'Mykonos', 'House of Thêom', 'Jean Paul Gaultier', 'Lattafa'].includes(f.house)
          : f.house === houseFilter);
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.house.toLowerCase().includes(q) ||
        f.inspiredBy.toLowerCase().includes(q) ||
        [...f.notes.top, ...f.notes.heart, ...f.notes.base].some((n) => n.toLowerCase().includes(q));
      return matchesStatus && matchesHouse && matchesSearch;
    });
  }, [fragrances, vaultTab, houseFilter, searchQuery]);

  const exportPayload = useMemo(
    () =>
      JSON.stringify(
        {
          system: 'ScentLab Global Fragrance Layering Studio v4.0',
          exportedAt: new Date().toISOString(),
          collectionCount: userCollection.length,
          catalogCount: fragrances.length,
          activeBlend: {
            anchor: { id: anchor.id, name: anchor.name, house: anchor.house, inUserCollection: anchor.inUserCollection },
            topLift: { id: topLift.id, name: topLift.name, house: topLift.house, inUserCollection: topLift.inUserCollection },
            telemetry
          },
          sprayZones,
          fragrances
        },
        null,
        2
      ),
    [userCollection.length, fragrances.length, anchor, topLift, telemetry, sprayZones, fragrances]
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
    a.download = 'scentlab-global-studio.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS = [
    { id: 'studio', label: 'Layering Lab', icon: Layers },
    { id: 'bodymap', label: 'Spray Zones', icon: User },
    { id: 'vault', label: 'Collection & Maceration', icon: Database },
    { id: 'niche', label: 'Niche Profiles', icon: Crown },
    { id: 'blueprint', label: 'Schema & Export', icon: Code2 }
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans selection:bg-cyan-500/30 overflow-x-hidden">
      {/* Fluid Tab & View Transition Animation */}
      <style>{`
        @keyframes scentFluidEnter {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.996);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-scent-view {
          animation: scentFluidEnter 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* =====================================================================
          PERSISTENT PRECISION NAVIGATION HEADER
         ===================================================================== */}
      <header className="sticky top-0 z-40 bg-[#070B14]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setViewMode('landing')}
              className="flex items-center gap-2.5 group text-left"
              title="Back to Editorial Overview"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 via-emerald-500/15 to-amber-500/20 border border-cyan-500/40 flex items-center justify-center group-hover:border-cyan-400 transition">
                <FlaskConical className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-tight text-white text-base">ScentLab</span>
                  <span className="hidden lg:inline-block px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-700/80 text-cyan-400">
                    GLOBAL LAB
                  </span>
                </div>
                <span className="block text-[10px] font-mono text-slate-400">
                  {userCollection.length > 0
                    ? `${userCollection.length} Saved Bottles • ${fragrances.length} Catalog`
                    : `Optional Collection • ${fragrances.length} Global Bottles`}
                </span>
              </div>
            </button>
          </div>

          <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800/90 overflow-x-auto max-w-full">
            <button
              onClick={() => setViewMode('landing')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 shrink-0 ${
                viewMode === 'landing'
                  ? 'bg-slate-800 text-white border border-slate-600/80 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Overview</span>
            </button>

            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = viewMode === 'workspace' && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => navigateToTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 text-white border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* =====================================================================
          MODE A: EDITORIAL LUXURY LANDING PAGE
         ===================================================================== */}
      {viewMode === 'landing' && (
        <div key="landing-view" className="animate-scent-view">
          <section className="relative border-b border-slate-800/70 overflow-hidden">
            <div className="absolute -top-32 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-24 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-xs font-mono text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>GLOBAL FRAGRANCE LAYERING & OLFACTORY STUDIO</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                  Engineer{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                    Olfactory Contrast
                  </span>{' '}
                  With Any Bottles.
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Built for fragrance enthusiasts worldwide. Pair any{' '}
                  <strong className="text-amber-300 font-medium">Base-Heavy Anchor</strong> with a crisp{' '}
                  <strong className="text-emerald-300 font-medium">Top-Lift</strong> from the open sample catalog
                  or add your own custom bottles—your personal collection is completely optional.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={() => navigateToTab('studio')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 transition-all"
                  >
                    <span>Launch Layering Lab</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => navigateToTab('vault')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 text-slate-200 font-medium text-sm transition"
                  >
                    <Database className="w-4 h-4 text-amber-400" />
                    <span>Browse Catalog / Optional Shelf</span>
                  </button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-500 uppercase text-[10px]">Jump to Lab:</span>
                  {[
                    { id: 'bodymap', label: 'Spray Zones' },
                    { id: 'niche', label: 'Niche Profiles' },
                    { id: 'blueprint', label: 'Schema & Export' }
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      onClick={() => navigateToTab(pill.id)}
                      className="px-3 py-1 rounded-full bg-slate-900/70 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 transition"
                    >
                      {pill.label} →
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <BottleStudioStage anchor={anchor} topLift={topLift} telemetry={telemetry} compact />
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0D1322]/90 border border-slate-800/80 text-xs">
                  <span className="text-slate-400">
                    Active Lab Blend:{' '}
                    <strong className="text-white">
                      {anchor.house} {anchor.name}
                    </strong>{' '}
                    + <strong className="text-emerald-300">{topLift.name}</strong>
                  </span>
                  <button
                    onClick={() => navigateToTab('studio')}
                    className="font-mono text-cyan-400 hover:text-cyan-300 shrink-0 ml-2"
                  >
                    Tune Blend →
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-b border-slate-800/70">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  Core Formulation Method
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">
                  Base-Heavy Anchor + Top-Lift Architecture
                </h2>
              </div>
              <p className="text-xs text-slate-400 max-w-md">
                Balance dense, warm bases with bright, volatile lifts to sustain projection without indoor
                overwhelming density.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-amber-500/25 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-xs font-mono uppercase text-amber-400">Layer 01 • Foundation</div>
                <h3 className="text-lg font-semibold text-white">Base-Heavy Anchor</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Resinous, woody, spicy, or sweet bases placed low on the chest for multi-hour depth and
                  longevity.
                </p>
              </div>

              <div className="rounded-2xl bg-[#0D1322]/90 border border-emerald-500/25 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <Wind className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-xs font-mono uppercase text-emerald-400">Layer 02 • Ventilation</div>
                <h3 className="text-lg font-semibold text-white">Crisp Top-Lift</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Citrus, green, minty, or aquatic profiles placed higher on collarbones and neck to lift the
                  opening and keep air breathable.
                </p>
              </div>

              <div className="rounded-2xl bg-[#0D1322]/90 border border-cyan-500/25 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
                  <Compass className="w-5 h-5 text-cyan-400" />
                </div>
                <div className="text-xs font-mono uppercase text-cyan-400">Layer 03 • Telemetry</div>
                <h3 className="text-lg font-semibold text-white">Tension & Heat Guard</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Real-time readouts for olfactory tension, cloying risk across indoor/outdoor shifts,
                  projection, longevity, and sillage.
                </p>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Optional Starter Presets
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">
                  Sample Layering Recipes (Customize Any Bottle)
                </h2>
              </div>
              <button
                onClick={() => navigateToTab('studio')}
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
              >
                Open Full Layering Lab <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {LAYERING_PRESETS.slice(0, 6).map((preset) => {
                const aFrag = fragrances.find((f) => f.id === preset.anchorId);
                const tFrag = fragrances.find((f) => f.id === preset.topLiftId);
                return (
                  <div
                    key={preset.id}
                    className="rounded-2xl bg-gradient-to-b from-[#0D1322] to-[#090D18] border border-slate-800/90 hover:border-cyan-500/40 p-5 flex flex-col justify-between transition group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          Starter Recipe
                        </span>
                        <span className="text-xs font-mono text-slate-400">{preset.longevityLabel}</span>
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
                        {preset.title}
                      </h3>
                      <div className="text-xs font-mono text-amber-300/90 mt-0.5 mb-3">
                        {preset.nicheTarget}
                      </div>

                      <div className="space-y-1.5 text-xs bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 mb-3">
                        <div className="flex justify-between">
                          <span className="text-amber-400 font-mono">Anchor ({preset.anchorSprays}x):</span>
                          <span className="text-slate-200 font-medium">{aFrag?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-emerald-400 font-mono">Top-Lift ({preset.topLiftSprays}x):</span>
                          <span className="text-slate-200 font-medium">{tFrag?.name}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed mb-4">{preset.notes}</p>
                    </div>

                    <button
                      onClick={() => applyPreset(preset, true)}
                      className="w-full py-2.5 rounded-xl bg-slate-800/90 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/40 text-xs font-mono text-white hover:text-cyan-300 flex items-center justify-center gap-1.5 transition"
                    >
                      <span>Load Recipe in Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* =====================================================================
          MODE B: SMOOTHLY FLOWING STUDIO WORKSPACE TABS
         ===================================================================== */}
      {viewMode === 'workspace' && (
        <main key={`${activeTab}-${tabTransitionKey}`} className="max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-scent-view">
          {/* -----------------------------------------------------------------
              TAB 1: LAYERING LAB
             ----------------------------------------------------------------- */}
          {activeTab === 'studio' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                      Optional Starter Presets
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    Select a starter recipe or pick any bottles independently below
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {LAYERING_PRESETS.slice(0, 5).map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => applyPreset(preset, false)}
                        className={`text-left p-3 rounded-xl border transition ${
                          isSelected
                            ? 'bg-slate-800/95 border-cyan-500/60 shadow-md'
                            : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                            Preset
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{preset.longevityLabel}</span>
                        </div>
                        <div className="text-xs font-semibold text-white truncate">{preset.title}</div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{preset.nicheTarget}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 space-y-4">
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="text-xs font-mono text-slate-400">Bottle Pool:</span>
                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                      <button
                        onClick={() => setFilterToCollection(false)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition ${
                          !filterToCollection
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        All Catalog ({fragrances.length})
                      </button>
                      <button
                        onClick={() => setFilterToCollection(true)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition ${
                          filterToCollection
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        My Shelf ({userCollection.length})
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-amber-500/25 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" /> 1. Base-Heavy Anchor
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{anchor.concentration}</span>
                    </div>

                    <select
                      value={anchor.id}
                      onChange={(e) => {
                        setAnchorId(e.target.value);
                        setActivePresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                    >
                      {selectorPool.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.house} — {f.name} ({f.concentration})
                        </option>
                      ))}
                    </select>

                    <div className="mt-2.5 text-[11px] text-slate-300 bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                      Profile: <span className="text-slate-200">{anchor.inspiredBy}</span>
                    </div>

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

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-emerald-500/25 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <Wind className="w-3.5 h-3.5" /> 2. Top-Lift Layer
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{topLift.concentration}</span>
                    </div>

                    <select
                      value={topLift.id}
                      onChange={(e) => {
                        setTopLiftId(e.target.value);
                        setActivePresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                    >
                      {selectorPool.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.house} — {f.name} ({f.concentration})
                        </option>
                      ))}
                    </select>

                    <div className="mt-2.5 text-[11px] text-slate-300 bg-slate-950/60 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                      Profile: <span className="text-slate-200">{topLift.inspiredBy}</span>
                    </div>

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
                        Heat Guard: {telemetry.cloyingRisk}
                      </span>
                      <span className="text-xs font-mono text-cyan-300">
                        Tension {telemetry.tensionScore}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{telemetry.cloyingMessage}</p>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <BottleStudioStage anchor={anchor} topLift={topLift} telemetry={telemetry} />

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-sky-400" /> 14-Hour Decay & Fusion Curve
                      </span>
                      <button
                        onClick={() => navigateToTab('bodymap')}
                        className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300"
                      >
                        Spray Zones ({telemetry.totalMlAtomized} ml) →
                      </button>
                    </div>
                    <LongevityCurveChart hourlyCurve={telemetry.hourlyCurve} />
                  </div>
                </div>

                <div className="lg:col-span-3 space-y-4">
                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" /> 6-Axis Olfactory Vectors
                    </h3>

                    <div className="space-y-3">
                      {[
                        { key: 'freshGreen', label: 'Fresh / Green / Mint', color: 'bg-emerald-400' },
                        { key: 'citrusAquatic', label: 'Citrus / Fruit / Aqua', color: 'bg-sky-400' },
                        { key: 'woodyEarthy', label: 'Woody / Cedar / Vetiver', color: 'bg-teal-400' },
                        { key: 'spicyResinous', label: 'Spicy / Cardamom / Amber', color: 'bg-amber-400' },
                        { key: 'sweetGourmand', label: 'Sweet / Vanilla / Tonka', color: 'bg-orange-400' },
                        { key: 'leatherSmoky', label: 'Leather / Smoky / Oud', color: 'bg-purple-400' }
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
                                className={`h-full rounded-full transition-all duration-200 ${axis.color}`}
                                style={{ width: `${val * 10}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 space-y-3">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-emerald-400" /> Note Progression
                    </h3>

                    <div>
                      <div className="text-[10px] font-mono uppercase text-emerald-400 mb-1">
                        Opening Lift
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{topLift.notes.top.join(', ')}</p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5">
                      <div className="text-[10px] font-mono uppercase text-sky-400 mb-1">
                        Heart Bridge
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {[...topLift.notes.heart.slice(0, 2), ...anchor.notes.heart.slice(0, 2)].join(', ')}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5">
                      <div className="text-[10px] font-mono uppercase text-amber-400 mb-1">
                        Anchor Drydown
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{anchor.notes.base.join(', ')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              TAB 2: SPRAY ZONES
             ----------------------------------------------------------------- */}
          {activeTab === 'bodymap' && (
            <AnatomicalBodyMap
              sprayZones={sprayZones}
              setSprayZones={setSprayZones}
              anchor={anchor}
              topLift={topLift}
              telemetry={telemetry}
            />
          )}

          {/* -----------------------------------------------------------------
              TAB 3: COLLECTION & MACERATION (OPTIONAL COLLECTION)
             ----------------------------------------------------------------- */}
          {activeTab === 'vault' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL', label: `Global Sample Catalog (${fragrances.length})` },
                    { id: 'COLLECTION', label: `Optional Saved Shelf (${userCollection.length})` }
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setVaultTab(st.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-mono transition ${
                        vaultTab === st.id
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-slate-950/70 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={houseFilter}
                    onChange={(e) => setHouseFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <option value="ALL">All Houses</option>
                    <option value="Afnan">Afnan</option>
                    <option value="Mykonos">Mykonos</option>
                    <option value="House of Thêom">House of Thêom</option>
                    <option value="Jean Paul Gaultier">Jean Paul Gaultier</option>
                    <option value="Lattafa">Lattafa</option>
                    <option value="DESIGNER_HOUSE">Hugo Boss / Coach / La Rive / Lagerfeld</option>
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search notes, houses, profiles..."
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Bottle
                  </button>
                </div>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddCustomBottle}
                  className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="House"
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
                    value={newBottle.inUserCollection ? 'YES' : 'NO'}
                    onChange={(e) => setNewBottle({ ...newBottle, inUserCollection: e.target.value === 'YES' })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="YES">Save to My Shelf</option>
                    <option value="NO">Catalog Only</option>
                  </select>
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
                    placeholder="Key Accords / Notes"
                    value={newBottle.inspiredBy}
                    onChange={(e) => setNewBottle({ ...newBottle, inspiredBy: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg px-3 py-2 text-xs"
                  >
                    Save Bottle
                  </button>
                </form>
              )}

              {filteredVaultFragrances.length === 0 ? (
                <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-8 text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    No bottles saved to your optional personal shelf yet. Toggle any catalog bottle into your
                    shelf or add a custom bottle.
                  </p>
                  <button
                    onClick={() => setVaultTab('ALL')}
                    className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-xs font-mono text-cyan-300"
                  >
                    Show Full Catalog
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredVaultFragrances.map((item) => {
                    const macPct = Math.min(100, Math.round((item.macerationDays / item.macerationTargetDays) * 100));
                    return (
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
                              onClick={() => toggleCollectionStatus(item.id)}
                              className={`px-2.5 py-0.5 rounded text-[10px] font-mono border transition ${
                                item.inUserCollection
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              {item.inUserCollection ? 'Saved' : '+ Save'}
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
                          </div>

                          <div className="text-xs text-slate-300 bg-slate-950/70 px-3 py-1.5 rounded-lg border border-slate-800/80 mb-3">
                            {item.inspiredBy}
                          </div>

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

                          <div className="mb-4">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-400" /> Maceration: {item.macerationDays}d /{' '}
                                {item.macerationTargetDays}d
                              </span>
                              <span>{macPct}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                                style={{ width: `${macPct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <button
                            onClick={() => incrementMaceration(item.id, 15)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-200"
                          >
                            +15d
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setAnchorId(item.id);
                                navigateToTab('studio');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-mono text-amber-300"
                            >
                              Anchor
                            </button>
                            <button
                              onClick={() => {
                                setTopLiftId(item.id);
                                navigateToTab('studio');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-mono text-emerald-300"
                            >
                              Top-Lift
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* -----------------------------------------------------------------
              TAB 4: NICHE PROFILES
             ----------------------------------------------------------------- */}
          {activeTab === 'niche' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
                <span className="text-xs font-mono uppercase tracking-wider text-amber-400">
                  Olfactory Style Inspiration
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Niche Contrast Profiles: PDM, Creed, Nishane & Maison Crivelli
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Structural layering blueprints inspired by distinct niche balance philosophies—use any
                  compatible bottles from the catalog or your own shelf.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {NICHE_HOUSES_MATRIX.map((niche) => (
                  <div
                    key={niche.id}
                    className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/90 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>{niche.house}</span>
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed mb-4">{niche.dnaSignature}</p>

                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 mb-3">
                        <div className="text-[10px] font-mono uppercase text-cyan-400 font-semibold mb-1">
                          Balanced Everyday Layering
                        </div>
                        <div className="text-xs font-semibold text-white">{niche.sampleRecipeLabel}</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <div className="text-[10px] font-mono uppercase text-amber-400 font-semibold mb-1">
                          High-Density / Extrait Pairing
                        </div>
                        <div className="text-xs font-semibold text-white">{niche.extraitRecipeLabel}</div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-[11px] text-slate-400">
                      <span>
                        <strong className="font-mono text-emerald-400 uppercase mr-1">Rule:</strong>
                        {niche.contrastRule}
                      </span>
                      <button
                        onClick={() => navigateToTab('studio')}
                        className="font-mono text-cyan-400 hover:text-cyan-300 shrink-0"
                      >
                        Try in Lab →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              TAB 5: SCHEMA & EXPORT
             ----------------------------------------------------------------- */}
          {activeTab === 'blueprint' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-cyan-400">Data Structure</span>
                    <h3 className="text-base font-semibold text-white">TypeScript Schema</h3>
                  </div>
                  <button
                    onClick={() => {
                      localStorage.removeItem(STORAGE_KEY);
                      setFragrances(INITIAL_FRAGRANCES);
                      setSprayZones(INITIAL_SPRAY_ZONES);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
                <pre className="flex-1 bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
                  {TYPESCRIPT_BLUEPRINT}
                </pre>
              </div>

              <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-emerald-400">Portable State</span>
                    <h3 className="text-base font-semibold text-white">JSON Export</h3>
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
      )}
    </div>
  );
}