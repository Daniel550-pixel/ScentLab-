import {
  CombinationAnalysis,
  Fragrance,
  LayeringGuideRule,
  LayeringTierResult,
  OlfactoryAxes,
  OlfactoryRadarAxis,
  OlfactoryRadarProfile,
  PerformanceAssessment,
  SprayProtocol,
  TemperatureProfile,
} from '../types/fragrance';
import { CONCENTRATION_STANDARDS, EXCEL_LAYERING_GUIDE } from '../data/excelDatabase';

export interface NoteMeta {
  name: string;
  color: string;
  glyph: string;
  layer: 'Top' | 'Hart' | 'Basis';
  family: string;
}

const NOTE_PALETTE: Record<string, Omit<NoteMeta, 'name'>> = {
  ananas: { color: '#FACC15', glyph: '🍍', layer: 'Top', family: 'Fruitig' },
  citrus: { color: '#FDE047', glyph: '🍋', layer: 'Top', family: 'Citrus' },
  citroen: { color: '#FDE047', glyph: '🍋', layer: 'Top', family: 'Citrus' },
  citroenschil: { color: '#FDE047', glyph: '🍋', layer: 'Top', family: 'Citrus' },
  bergamot: { color: '#A3E635', glyph: '🍋', layer: 'Top', family: 'Citrus' },
  grapefruit: { color: '#FB7185', glyph: '🍊', layer: 'Top', family: 'Citrus' },
  appel: { color: '#84CC16', glyph: '🍏', layer: 'Top', family: 'Fruitig' },
  peer: { color: '#BEF264', glyph: '🍐', layer: 'Top', family: 'Fruitig' },
  kiwi: { color: '#4ADE80', glyph: '🥝', layer: 'Top', family: 'Groen / Fruitig' },
  'zwarte bes': { color: '#9333EA', glyph: '🫐', layer: 'Top', family: 'Fruitig' },
  framboos: { color: '#F43F5E', glyph: '🫐', layer: 'Top', family: 'Fruitig' },
  pruim: { color: '#7E22CE', glyph: '🟣', layer: 'Hart', family: 'Fruitig' },
  munt: { color: '#2DD4BF', glyph: '🌿', layer: 'Top', family: 'Aromatisch / Fris' },
  gember: { color: '#FBBF24', glyph: '🫚', layer: 'Top', family: 'Kruidig / Fris' },
  rozemarijn: { color: '#34D399', glyph: '🌿', layer: 'Top', family: 'Aromatisch' },
  salie: { color: '#10B981', glyph: '🌿', layer: 'Hart', family: 'Aromatisch' },
  lavendel: { color: '#A78BFA', glyph: '🪻', layer: 'Hart', family: 'Aromatisch' },
  jeneverbes: { color: '#38BDF8', glyph: '🌲', layer: 'Top', family: 'Aromatisch' },
  kers: { color: '#F43F5E', glyph: '🍒', layer: 'Hart', family: 'Fruitig / Gourmand' },
  amandel: { color: '#FDBA74', glyph: '🌰', layer: 'Hart', family: 'Gourmand' },
  berk: { color: '#CBD5E1', glyph: '🌲', layer: 'Hart', family: 'Hout / Rokerig' },
  kaneel: { color: '#D97706', glyph: '🪵', layer: 'Hart', family: 'Kruidig / Warm' },
  kardemom: { color: '#34D399', glyph: '🌿', layer: 'Hart', family: 'Kruidig' },
  nootmuskaat: { color: '#B45309', glyph: '✦', layer: 'Hart', family: 'Kruidig' },
  peper: { color: '#94A3B8', glyph: '⚫', layer: 'Top', family: 'Kruidig' },
  'zwarte peper': { color: '#64748B', glyph: '⚫', layer: 'Top', family: 'Kruidig' },
  'roze peper': { color: '#FB7185', glyph: '🔴', layer: 'Top', family: 'Kruidig' },
  steranijs: { color: '#818CF8', glyph: '✦', layer: 'Hart', family: 'Kruidig' },
  zoethout: { color: '#475569', glyph: '✦', layer: 'Hart', family: 'Kruidig / Donker' },
  koffie: { color: '#B45309', glyph: '☕', layer: 'Hart', family: 'Gourmand / Gebrand' },
  praline: { color: '#D97706', glyph: '🍫', layer: 'Basis', family: 'Gourmand' },
  karamel: { color: '#F59E0B', glyph: '🍯', layer: 'Basis', family: 'Gourmand' },
  toffee: { color: '#D97706', glyph: '🍯', layer: 'Basis', family: 'Gourmand' },
  dadels: { color: '#92400E', glyph: '✦', layer: 'Hart', family: 'Gourmand' },
  honing: { color: '#F59E0B', glyph: '🍯', layer: 'Hart', family: 'Gourmand / Warm' },
  kastanje: { color: '#B45309', glyph: '🌰', layer: 'Hart', family: 'Gourmand / Hout' },
  cacao: { color: '#78350F', glyph: '🍫', layer: 'Hart', family: 'Gourmand / Donker' },
  iris: { color: '#C084FC', glyph: '🌸', layer: 'Hart', family: 'Poederig / Bloemig' },
  oranjebloesem: { color: '#FDE68A', glyph: '🌼', layer: 'Hart', family: 'Bloemig' },
  viooltjesblad: { color: '#818CF8', glyph: '🍃', layer: 'Hart', family: 'Groen / Leer' },
  roos: { color: '#FB7185', glyph: '🌹', layer: 'Hart', family: 'Bloemig' },
  'zwarte thee': { color: '#92400E', glyph: '🍵', layer: 'Hart', family: 'Aromatisch' },
  vanille: { color: '#FDE68A', glyph: '🌼', layer: 'Basis', family: 'Zoet / Oriëntaals' },
  'zwarte vanille': { color: '#FBBF24', glyph: '🌼', layer: 'Basis', family: 'Zoet / Oriëntaals' },
  tonkaboon: { color: '#D97706', glyph: '✦', layer: 'Basis', family: 'Zoet / Oriëntaals' },
  oud: { color: '#A855F7', glyph: '🕯️', layer: 'Basis', family: 'Oud / Hars' },
  leer: { color: '#C2410C', glyph: '🧥', layer: 'Basis', family: 'Leer' },
  tabak: { color: '#9A3412', glyph: '🍂', layer: 'Basis', family: 'Tabak / Warm' },
  amber: { color: '#F59E0B', glyph: '🔶', layer: 'Basis', family: 'Amber / Hars' },
  amberhout: { color: '#D97706', glyph: '🔶', layer: 'Basis', family: 'Amber / Hout' },
  ambergris: { color: '#94A3B8', glyph: '🌊', layer: 'Basis', family: 'Marien / Amber' },
  ambroxan: { color: '#38BDF8', glyph: '💎', layer: 'Basis', family: 'Mineraal / Amber' },
  eikenmos: { color: '#10B981', glyph: '🍃', layer: 'Basis', family: 'Chypre / Mos' },
  cederhout: { color: '#B45309', glyph: '🪵', layer: 'Basis', family: 'Hout' },
  sandelhout: { color: '#D97706', glyph: '🪵', layer: 'Basis', family: 'Hout' },
  hout: { color: '#92400E', glyph: '🪵', layer: 'Basis', family: 'Hout' },
  vetiver: { color: '#22C55E', glyph: '🌱', layer: 'Basis', family: 'Hout / Aards' },
  patchouli: { color: '#78350F', glyph: '🍂', layer: 'Basis', family: 'Aards / Hout' },
  wierook: { color: '#C084FC', glyph: '💨', layer: 'Basis', family: 'Rokerig / Hars' },
  hars: { color: '#A855F7', glyph: '🔶', layer: 'Basis', family: 'Hars' },
  saffraan: { color: '#EA580C', glyph: '✨', layer: 'Hart', family: 'Kruidig / Luxe' },
  hennep: { color: '#16A34A', glyph: '🌿', layer: 'Hart', family: 'Groen / Rokerig' },
  rum: { color: '#D97706', glyph: '🥃', layer: 'Hart', family: 'Boozy / Warm' },
  zeezout: { color: '#38BDF8', glyph: '🌊', layer: 'Top', family: 'Marien' },
  zeewier: { color: '#0D9488', glyph: '🌊', layer: 'Hart', family: 'Marien' },
  truffel: { color: '#57534E', glyph: '✦', layer: 'Basis', family: 'Aards' },
  tijm: { color: '#22C55E', glyph: '🌿', layer: 'Top', family: 'Aromatisch' },
  ambrette: { color: '#CBD5E1', glyph: '✦', layer: 'Hart', family: 'Muskus' },
  'gedroogd fruit': { color: '#B45309', glyph: '✦', layer: 'Hart', family: 'Fruitig / Warm' },
  kruiden: { color: '#EA580C', glyph: '✦', layer: 'Hart', family: 'Kruidig' },
  mandarijn: { color: '#FB923C', glyph: '🍊', layer: 'Top', family: 'Citrus' },
  mango: { color: '#F59E0B', glyph: '🥭', layer: 'Top', family: 'Tropisch Fruitig' },
  cognac: { color: '#B45309', glyph: '🥃', layer: 'Hart', family: 'Boozy / Warm' },
  'bourbon vanille': { color: '#FBBF24', glyph: '🌼', layer: 'Basis', family: 'Zoet / Oriëntaals' },
  guaiachout: { color: '#78350F', glyph: '🪵', layer: 'Basis', family: 'Hout / Rokerig' },
  'benzoë': { color: '#D97706', glyph: '🔶', layer: 'Basis', family: 'Hars / Warm' },
  'warm hout': { color: '#92400E', glyph: '🪵', layer: 'Basis', family: 'Hout' },
  vijg: { color: '#4ADE80', glyph: '🍃', layer: 'Hart', family: 'Groen / Fruitig' },
  'groene vijg': { color: '#22C55E', glyph: '🍃', layer: 'Hart', family: 'Groen / Fruitig' },
  kokosnoot: { color: '#F8FAFC', glyph: '🥥', layer: 'Hart', family: 'Zonnig / Crème' },
  zeewater: { color: '#38BDF8', glyph: '🌊', layer: 'Top', family: 'Marien' },
  'mariene noten': { color: '#0EA5E9', glyph: '🌊', layer: 'Top', family: 'Marien' },
  bloedsinaasappel: { color: '#EA580C', glyph: '🍊', layer: 'Top', family: 'Citrus' },
  sinaasappel: { color: '#FB923C', glyph: '🍊', layer: 'Top', family: 'Citrus' },
  'roze grapefruit': { color: '#FB7185', glyph: '🍊', layer: 'Top', family: 'Citrus' },
  neroli: { color: '#FDE68A', glyph: '🌼', layer: 'Top', family: 'Citrus / Bloemig' },
  aldehyden: { color: '#E0F2FE', glyph: '✨', layer: 'Top', family: 'Sprankelend / Schoon' },
  'witte muskus': { color: '#F1F5F9', glyph: '☁️', layer: 'Basis', family: 'Muskus' },
  muskus: { color: '#CBD5E1', glyph: '☁️', layer: 'Basis', family: 'Muskus' },
  cranberry: { color: '#E11D48', glyph: '🍒', layer: 'Top', family: 'Fruitig' },
  katoenbloem: { color: '#E2E8F0', glyph: '☁️', layer: 'Hart', family: 'Bloemig / Schoon' },
  basilicum: { color: '#16A34A', glyph: '🌿', layer: 'Top', family: 'Aromatisch' },
  'groene noten': { color: '#22C55E', glyph: '🌿', layer: 'Top', family: 'Groen' },
  limoen: { color: '#A3E635', glyph: '🍋', layer: 'Top', family: 'Citrus' },
  petitgrain: { color: '#4ADE80', glyph: '🌿', layer: 'Top', family: 'Citrus / Groen' },
  jasmijn: { color: '#FEF9C3', glyph: '🌼', layer: 'Hart', family: 'Bloemig' },
  elemi: { color: '#F59E0B', glyph: '✨', layer: 'Hart', family: 'Hars / Kruidig' },
  labdanum: { color: '#B45309', glyph: '🔶', layer: 'Basis', family: 'Hars / Amber' },
  geranium: { color: '#FB7185', glyph: '🌸', layer: 'Hart', family: 'Bloemig / Aromatisch' },
  kasjmierhout: { color: '#A8A29E', glyph: '🪵', layer: 'Basis', family: 'Hout / Zacht' },
  sinaasappelbloesem: { color: '#FDE68A', glyph: '🌼', layer: 'Hart', family: 'Bloemig' },
  lychee: { color: '#FDA4AF', glyph: '🫐', layer: 'Top', family: 'Fruitig' },
  roze: { color: '#FB7185', glyph: '🌹', layer: 'Hart', family: 'Bloemig' },
  kastanjehout: { color: '#92400E', glyph: '🌰', layer: 'Hart', family: 'Hout / Warm' },
  rook: { color: '#64748B', glyph: '💨', layer: 'Basis', family: 'Rokerig' },
  marigold: { color: '#FBBF24', glyph: '🌼', layer: 'Hart', family: 'Bloemig' },
  ceder: { color: '#B45309', glyph: '🪵', layer: 'Basis', family: 'Hout' },
};

export function getNoteMeta(noteName: string, index: number): NoteMeta {
  const key = noteName.toLowerCase().trim();
  if (NOTE_PALETTE[key]) {
    return { name: noteName, ...NOTE_PALETTE[key] };
  }
  const fallbackColors = ['#38BDF8', '#F59E0B', '#A78BFA', '#34D399', '#F472B6'];
  const layer: 'Top' | 'Hart' | 'Basis' = index === 0 ? 'Top' : index === 1 ? 'Hart' : 'Basis';
  return {
    name: noteName,
    color: fallbackColors[index % fallbackColors.length],
    glyph: '✦',
    layer,
    family: 'Overig',
  };
}

export function deriveTintFromNotes(
  notes: string[],
  temp: TemperatureProfile,
  concentration: string
): string {
  const joined = notes.join(' ').toLowerCase();
  if (joined.includes('kers')) return '#E11D48';
  if (joined.includes('koffie')) return '#92400E';
  if (joined.includes('oud') || joined.includes('wierook')) return '#9333EA';
  if (joined.includes('leer') || joined.includes('tabak')) return '#B45309';
  if (joined.includes('ananas') || joined.includes('citrus') || joined.includes('bergamot')) return '#EAB308';
  if (joined.includes('kiwi') || joined.includes('groen') || joined.includes('eikenmos')) return '#22C55E';
  if (concentration.toLowerCase().includes('elixir')) return '#2563EB';
  if (temp === 'Fris') return '#38BDF8';
  return '#D97706';
}

export function getSharedNotes(a: Fragrance, b: Fragrance): string[] {
  return a.notes.filter((n) => b.notes.some((m) => m.toLowerCase() === n.toLowerCase()));
}

export function analyzeOlfactoryAxes(fragrance: Fragrance): OlfactoryAxes {
  if (!fragrance.notes || fragrance.notes.length === 0) {
    return {
      known: false,
      zoetheid: null,
      frisheid: null,
      donkerte: null,
      warmte: null,
      hout: null,
      oud: null,
      families: [],
    };
  }

  const lower = fragrance.notes.map((n) => n.toLowerCase());
  const hasAny = (list: string[]) => lower.filter((n) => list.some((k) => n.includes(k))).length;

  const sweetCount = hasAny(['vanille', 'honing', 'praline', 'karamel', 'toffee', 'dadels', 'tonkaboon', 'kers', 'rum', 'cacao', 'amandel']);
  const freshCount = hasAny(['bergamot', 'citroen', 'grapefruit', 'kiwi', 'appel', 'peer', 'munt', 'zeezout', 'zeewier', 'gember', 'salie', 'rozemarijn', 'ambroxan']);
  const darkCount = hasAny(['oud', 'leer', 'tabak', 'wierook', 'eikenmos', 'hennep', 'zoethout', 'truffel', 'zwarte peper', 'hars', 'patchouli']);
  const warmCount = hasAny(['kaneel', 'kardemom', 'nootmuskaat', 'amber', 'saffraan', 'vanille', 'tabak', 'koffie', 'kastanje', 'honing']);
  const woodCount = hasAny(['cederhout', 'sandelhout', 'hout', 'berk', 'vetiver', 'patchouli', 'eikenmos']);
  const oudCount = hasAny(['oud']);

  const clamp10 = (val: number) => Math.max(0, Math.min(10, Math.round(val)));

  const zoetheid = clamp10(sweetCount * 2.7 + (fragrance.temp === 'Warm' ? 1.5 : 0));
  const frisheid = clamp10(freshCount * 2.6 + (fragrance.temp === 'Fris' ? 2 : 0));
  const donkerte = clamp10(darkCount * 2.5 + (fragrance.temp === 'Donker' ? 2.5 : 0));
  const warmte = clamp10(warmCount * 2.2 + (fragrance.temp === 'Warm' ? 2 : fragrance.temp === 'Donker' ? 1.5 : 0));
  const hout = clamp10(woodCount * 3);
  const oud = clamp10(oudCount * 7 + (oudCount > 0 && fragrance.heaviness && fragrance.heaviness >= 8 ? 2 : 0));

  const families = Array.from(
    new Set(fragrance.notes.map((n, i) => getNoteMeta(n, i).family))
  );

  return {
    known: true,
    zoetheid,
    frisheid,
    donkerte,
    warmte,
    hout,
    oud,
    families,
  };
}

export function combineOlfactoryAxes(a: Fragrance, b: Fragrance): OlfactoryAxes {
  const axA = analyzeOlfactoryAxes(a);
  const axB = analyzeOlfactoryAxes(b);

  if (!axA.known || !axB.known) {
    return {
      known: false,
      zoetheid: null,
      frisheid: null,
      donkerte: null,
      warmte: null,
      hout: null,
      oud: null,
      families: Array.from(new Set([...axA.families, ...axB.families])),
    };
  }

  const avg = (x: number | null, y: number | null) =>
    x !== null && y !== null ? Math.round(((x + y) / 2) * 10) / 10 : null;

  return {
    known: true,
    zoetheid: avg(axA.zoetheid, axB.zoetheid),
    frisheid: avg(axA.frisheid, axB.frisheid),
    donkerte: avg(axA.donkerte, axB.donkerte),
    warmte: avg(axA.warmte, axB.warmte),
    hout: avg(axA.hout, axB.hout),
    oud: Math.max(axA.oud ?? 0, axB.oud ?? 0),
    families: Array.from(new Set([...axA.families, ...axB.families])),
  };
}

const RADAR_AXIS_DEFINITIONS: Array<{
  key: OlfactoryRadarAxis['key'];
  label: string;
  shortLabel: string;
  keywords: string[];
  matchesNote: (noteLower: string) => boolean;
  tempBonus: (temp: TemperatureProfile) => number;
}> = [
  {
    key: 'citrus',
    label: 'Citrus & Fris',
    shortLabel: 'Citrus',
    keywords: [
      'citrus',
      'citroen',
      'citroenschil',
      'bergamot',
      'grapefruit',
      'ananas',
      'appel',
      'peer',
      'kiwi',
      'munt',
      'zeezout',
      'zeewier',
      'ambroxan',
      'zwarte bes',
      'framboos',
      'pruim',
    ],
    matchesNote: (noteLower) =>
      [
        'citrus',
        'citroen',
        'citroenschil',
        'bergamot',
        'grapefruit',
        'ananas',
        'appel',
        'peer',
        'kiwi',
        'munt',
        'zeezout',
        'zeewier',
        'ambroxan',
        'zwarte bes',
        'framboos',
        'pruim',
      ].some((k) => noteLower.includes(k)),
    tempBonus: (temp) => (temp === 'Fris' ? 1.0 : 0),
  },
  {
    key: 'woody',
    label: 'Hout & Mos',
    shortLabel: 'Hout',
    keywords: [
      'cederhout',
      'sandelhout',
      'hout',
      'berk',
      'vetiver',
      'eikenmos',
      'patchouli',
      'amberhout',
      'truffel',
    ],
    matchesNote: (noteLower) =>
      [
        'cederhout',
        'sandelhout',
        'hout',
        'berk',
        'vetiver',
        'eikenmos',
        'patchouli',
        'amberhout',
        'truffel',
      ].some((k) => noteLower.includes(k)),
    tempBonus: () => 0,
  },
  {
    key: 'floral',
    label: 'Bloemig & Poeder',
    shortLabel: 'Bloemig',
    keywords: ['iris', 'oranjebloesem', 'roos', 'viooltjesblad', 'lavendel', 'ambrette'],
    matchesNote: (noteLower) =>
      ['iris', 'oranjebloesem', 'roos', 'viooltjesblad', 'lavendel', 'ambrette'].some((k) =>
        k === 'roos' ? noteLower === 'roos' || noteLower.includes('roos') && !noteLower.includes('rozemarijn') : noteLower.includes(k)
      ),
    tempBonus: () => 0,
  },
  {
    key: 'spicy',
    label: 'Kruidig & Aromatisch',
    shortLabel: 'Kruidig',
    keywords: [
      'kaneel',
      'kardemom',
      'nootmuskaat',
      'peper',
      'zwarte peper',
      'roze peper',
      'gember',
      'saffraan',
      'steranijs',
      'zoethout',
      'salie',
      'rozemarijn',
      'jeneverbes',
      'tijm',
      'kruiden',
      'zwarte thee',
    ],
    matchesNote: (noteLower) =>
      [
        'kaneel',
        'kardemom',
        'nootmuskaat',
        'peper',
        'zwarte peper',
        'roze peper',
        'gember',
        'saffraan',
        'steranijs',
        'zoethout',
        'salie',
        'rozemarijn',
        'jeneverbes',
        'tijm',
        'kruiden',
        'zwarte thee',
      ].some((k) => noteLower.includes(k)),
    tempBonus: (temp) => (temp === 'Warm' ? 0.6 : 0),
  },
  {
    key: 'sweet',
    label: 'Zoet & Gourmand',
    shortLabel: 'Zoet',
    keywords: [
      'vanille',
      'zwarte vanille',
      'tonkaboon',
      'honing',
      'praline',
      'karamel',
      'toffee',
      'dadels',
      'koffie',
      'cacao',
      'kastanje',
      'kers',
      'amandel',
      'rum',
      'amber',
      'ambergris',
      'gedroogd fruit',
    ],
    matchesNote: (noteLower) =>
      [
        'vanille',
        'zwarte vanille',
        'tonkaboon',
        'honing',
        'praline',
        'karamel',
        'toffee',
        'dadels',
        'koffie',
        'cacao',
        'kastanje',
        'kers',
        'amandel',
        'rum',
        'ambergris',
        'gedroogd fruit',
      ].some((k) => noteLower.includes(k)) ||
      (noteLower.includes('amber') && !noteLower.includes('amberhout')),
    tempBonus: (temp) => (temp === 'Warm' ? 0.8 : 0),
  },
  {
    key: 'smoky',
    label: 'Oud, Leer & Rook',
    shortLabel: 'Oud / Rook',
    keywords: ['oud', 'leer', 'tabak', 'wierook', 'hars', 'hennep'],
    matchesNote: (noteLower) =>
      ['oud', 'leer', 'tabak', 'wierook', 'hars', 'hennep'].some((k) => noteLower.includes(k)),
    tempBonus: (temp) => (temp === 'Donker' ? 1.2 : 0),
  },
];

export function computeOlfactoryRadarProfile(fragrance: Fragrance): OlfactoryRadarProfile {
  if (!fragrance.notes || fragrance.notes.length === 0) {
    return {
      known: false,
      axes: [],
    };
  }

  const totalNotes = fragrance.notes.length;

  const axes: OlfactoryRadarAxis[] = RADAR_AXIS_DEFINITIONS.map((def) => {
    const matchedNotes = fragrance.notes.filter((note) =>
      def.matchesNote(note.toLowerCase().trim())
    );

    if (matchedNotes.length === 0) {
      return {
        key: def.key,
        label: def.label,
        shortLabel: def.shortLabel,
        score: 0,
        matchedNotes: [],
      };
    }

    const ratio = matchedNotes.length / totalNotes;
    const rawScore = matchedNotes.length * 2.6 + ratio * 4.5 + def.tempBonus(fragrance.temp);
    const score = Math.round(Math.min(10, Math.max(0, rawScore)) * 10) / 10;

    return {
      key: def.key,
      label: def.label,
      shortLabel: def.shortLabel,
      score,
      matchedNotes,
    };
  });

  return {
    known: true,
    axes,
  };
}

export function getConcentrationPerformance(f: Fragrance): PerformanceAssessment {
  const concLower = f.concentration.toLowerCase();
  const matchedStandard =
    CONCENTRATION_STANDARDS.find((c) => concLower.includes(c.code.toLowerCase())) ||
    (concLower.includes('elixir') ? CONCENTRATION_STANDARDS.find((c) => c.code === 'Extrait') : undefined);

  if (f.sourceDataMissing && f.heaviness === null) {
    return {
      projection: matchedStandard
        ? `Onbekend voor specifieke fles (algemene ${f.concentration}-indicatie: ${matchedStandard.projectionNote})`
        : 'Onbekend (geen performancegegevens in bronbestand)',
      sillage: matchedStandard
        ? `Onbekend voor specifieke fles (algemene ${f.concentration}-indicatie: ${matchedStandard.sillageNote})`
        : 'Onbekend',
      longevity: matchedStandard
        ? `Onbekend voor specifieke fles (algemene ${f.concentration}-indicatie: ${matchedStandard.longevityNote})`
        : 'Onbekend',
      intensity: 'Onbekend (zwaartescore niet opgenomen in Excel)',
      skinDevelopment: matchedStandard ? matchedStandard.skinBehavior : 'Onbekend',
      isKnown: false,
    };
  }

  const h = f.heaviness ?? 5;
  const projection =
    h >= 9
      ? 'Zeer hoog (sterke directe aanwezigheid; spaarzaam doseren)'
      : h >= 7
      ? 'Gemiddeld tot hoog (duidelijk merkbaar binnen armlengte)'
      : h >= 5
      ? 'Gebalanceerd (gecontroleerde dagelijkse projectie)'
      : 'Licht tot gemiddeld (luchtig en dicht bij de huid na opening)';

  const sillage =
    f.concWeight >= 4 || h >= 8
      ? 'Dicht en langdurig geurspoor'
      : f.concWeight === 1
      ? 'Luchtig spoor met nadruk op de eerste uren'
      : 'Gelijkmatig geurspoor';

  const longevity = matchedStandard
    ? `${matchedStandard.longevityNote} (op basis van ${f.concentration} en zwaarte ${h}/10)`
    : 'Onbekend';

  const intensity = `${h}/10 (${f.temp !== 'Niet opgegeven' ? f.temp : 'karakter onbekend'})`;
  const skinDevelopment = matchedStandard
    ? matchedStandard.skinBehavior
    : 'Geen concentratiespecificatie beschikbaar.';

  return {
    projection,
    sillage,
    longevity,
    intensity,
    skinDevelopment,
    isKnown: true,
  };
}

export function matchExcelGuideRule(a: Fragrance, b: Fragrance): LayeringGuideRule | null {
  const cA = a.concentration.toUpperCase();
  const cB = b.concentration.toUpperCase();
  const hasElixir = cA.includes('ELIXIR') || cB.includes('ELIXIR');
  const hasExtrait = cA.includes('EXTRAIT') || cB.includes('EXTRAIT');
  const hasEDT = cA.includes('EDT') || cB.includes('EDT');
  const hasEDP = cA.includes('EDP') || cB.includes('EDP');

  if (hasElixir && hasEDT) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'EDT op Elixir') ?? null;
  if (hasElixir && hasEDP) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'EDP op Elixir') ?? null;
  if (hasExtrait && hasEDT) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'Extrait op EDT') ?? null;
  if (hasEDP && hasEDT) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'EDP op EDT') ?? null;

  const segA = a.segment.toLowerCase();
  const segB = b.segment.toLowerCase();
  const aDupe = segA.includes('dupe') || segA.includes('arabisch');
  const bDupe = segB.includes('dupe') || segB.includes('arabisch');
  const aNiche = segA.includes('niche');
  const bNiche = segB.includes('niche');
  const aDesigner = segA.includes('designer');
  const bDesigner = segB.includes('designer');

  if ((aDupe && bNiche) || (bDupe && aNiche)) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'Dupe + Niche') ?? null;
  if ((aNiche && bDesigner) || (bNiche && aDesigner)) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'Niche + Designer') ?? null;
  if ((aDupe && bDesigner) || (bDupe && aDesigner)) return EXCEL_LAYERING_GUIDE.find((r) => r.type === 'Dupe + Designer') ?? null;

  return null;
}

export function getConcentrationStackLabel(a: Fragrance, b: Fragrance): string {
  const heavier = a.concWeight >= b.concWeight ? a : b;
  const lighter = a.concWeight >= b.concWeight ? b : a;
  if (heavier.concentration === lighter.concentration) {
    return `${heavier.concentration} naast ${lighter.concentration}`;
  }
  return `${lighter.concentration} op ${heavier.concentration}`;
}

export function buildSprayProtocol(a: Fragrance, b: Fragrance): SprayProtocol {
  const matchedGuideRule = matchExcelGuideRule(a, b);
  const weightA = a.heaviness ?? 5;
  const weightB = b.heaviness ?? 5;
  const scoreA = a.concWeight * 2 + weightA;
  const scoreB = b.concWeight * 2 + weightB;

  const first = scoreA >= scoreB ? a : b;
  const second = first.id === a.id ? b : a;

  const firstHasKnownWeight = first.heaviness !== null;
  const secondHasKnownWeight = second.heaviness !== null;

  let spraysFirst = '1–2 sprays (experimentele richtlijn)';
  let spraysSecond = '2 sprays (experimentele richtlijn)';

  if (first.concWeight >= 4 || (firstHasKnownWeight && (first.heaviness ?? 0) >= 8)) {
    spraysFirst = '1 spray (max. 2 bij openlucht — experimentele richtlijn)';
  } else if (first.concWeight >= 2) {
    spraysFirst = '2 sprays (experimentele richtlijn)';
  }

  if (second.concWeight === 1 || (secondHasKnownWeight && (second.heaviness ?? 10) <= 4)) {
    spraysSecond = '2–3 sprays (experimentele richtlijn)';
  } else if (second.concWeight >= 4 || (secondHasKnownWeight && (second.heaviness ?? 0) >= 8)) {
    spraysSecond = '1 spray (experimentele richtlijn)';
  } else {
    spraysSecond = '1–2 sprays (experimentele richtlijn)';
  }

  const placementFirst =
    first.concWeight >= 3 || (first.heaviness ?? 0) >= 8
      ? 'Warme huid onder kleding (borstbeen / sleutelbeen) voor gecontroleerde verdamping'
      : 'Borst en/of binnenzijde polsen (direct op de huid)';

  const placementSecond =
    second.concWeight === 1 || second.temp === 'Fris'
      ? 'Zijkanten van de hals, schouders of bovenkleding voor directe opening en lift'
      : 'Hals of op aparte huidzone (niet direct over de eerste spray wrijven)';

  const waitTime =
    first.concWeight >= 3
      ? '2 tot 4 minuten wachten tot de alcohol is verdampt en de olie-basis zich op de huid hecht'
      : '1 tot 2 minuten wachten tussen laag 1 en laag 2';

  let expectedDevelopment = '';
  if (a.notes.length > 0 && b.notes.length > 0) {
    expectedDevelopment = `Eerste 30 min: ${second.name} opent met ${second.notes.slice(0, 2).join(' & ')}. Na 1–3 uur: overgang naar het hart en de basis van ${first.name} (${first.notes.slice(-2).join(' & ')}).`;
  } else if (matchedGuideRule) {
    expectedDevelopment = `${matchedGuideRule.effect} (Specifieke nootontwikkeling onbekend omdat niet alle geurnoten in de bron staan.)`;
  } else {
    expectedDevelopment =
      'Geurontwikkeling per fase is slechts gedeeltelijk te voorspellen omdat geurnoten voor ten minste één fles ontbreken in het bronbestand.';
  }

  const dataBasis =
    a.sourceDataMissing || b.sourceDataMissing
      ? 'Gebaseerd op concentratiecategorieën en Excel-richtlijnen (ontbrekende noot-/zwaartedata zijn niet aangevuld).'
      : 'Gebaseerd op concentratiegewicht, geverifieerde zwaarte (1–10) en geurnoten uit de SCENTLAB-database.';

  return {
    first,
    second,
    spraysFirst,
    spraysSecond,
    placementFirst,
    placementSecond,
    waitTime,
    expectedDevelopment,
    matchedGuideRule,
    isExperimentalDisclaimer:
      'Sprayaantallen zijn experimentele laboratoriumrichtlijnen; huidchemie, temperatuur en luchtvochtigheid beïnvloeden het daadwerkelijke resultaat.',
    dataBasis,
  };
}

export function computeFourTiers(
  base: Fragrance,
  pool: Fragrance[],
  partnerLookup: Record<string, Fragrance>,
  preferAlgorithmic: boolean = false
): LayeringTierResult[] {
  if (!preferAlgorithmic && base.matrixPairings && base.matrixPairings.length > 0) {
    return base.matrixPairings
      .map((item): LayeringTierResult | null => {
        const partner = partnerLookup[item.partnerId];
        if (!partner) return null;
        return {
          tier: item.tier,
          subtitle: item.subtitle,
          color: item.color,
          partner,
          reason: item.reason,
          sourceText: item.sourceText,
          recommendationSource: 'excel_matrix',
          protocol: buildSprayProtocol(base, partner),
        };
      })
      .filter((x): x is LayeringTierResult => x !== null);
  }

  const candidates = pool.filter((f) => f.id !== base.id && !f.isPartnerOnly);
  if (candidates.length === 0) return [];

  const used = new Set<string>();
  const baseWeight = base.heaviness ?? 5;

  // GOED
  let good: Fragrance | null = null;
  let goodScore = -999;
  for (const c of candidates) {
    const shared = getSharedNotes(base, c).length;
    const wDiff = Math.abs(baseWeight - (c.heaviness ?? 5));
    const sameTemp = base.temp !== 'Niet opgegeven' && base.temp === c.temp ? 2 : 0;
    const score = shared * 4 + sameTemp - wDiff * 0.85;
    if (score > goodScore) {
      goodScore = score;
      good = c;
    }
  }
  if (good) used.add(good.id);

  // BETER
  let better: Fragrance | null = null;
  let betterScore = -999;
  for (const c of candidates) {
    if (used.has(c.id)) continue;
    const concDiff = Math.abs(base.concWeight - c.concWeight);
    const shared = getSharedNotes(base, c).length;
    const wDiff = Math.abs(baseWeight - (c.heaviness ?? 5));
    const contrastBonus = wDiff >= 1 && wDiff <= 4 ? 2.5 : 0;
    const score = concDiff * 3.5 + shared * 2.5 + contrastBonus;
    if (score > betterScore) {
      betterScore = score;
      better = c;
    }
  }
  if (better) used.add(better.id);

  // BEST
  let best: Fragrance | null = null;
  let bestScore = -999;
  const textureNotes = ['leer', 'eikenmos', 'oud', 'iris', 'wierook', 'tabak', 'saffraan', 'kastanje'];
  for (const c of candidates) {
    if (used.has(c.id)) continue;
    const shared = getSharedNotes(base, c).length;
    const segBonus = base.segment !== c.segment ? 5 : 0;
    const textureBonus =
      c.notes.some((n) => textureNotes.includes(n)) || base.notes.some((n) => textureNotes.includes(n))
        ? 2.5
        : 0;
    const score = segBonus + shared * 3 + textureBonus + (base.concWeight !== c.concWeight ? 1.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (best) used.add(best.id);

  // GLOEDNIEUW
  let fresh: Fragrance | null = null;
  let freshScore = -999;
  for (const c of candidates) {
    if (used.has(c.id)) continue;
    const wDiff = Math.abs(baseWeight - (c.heaviness ?? 5));
    const oppTemp =
      (base.temp === 'Fris' && (c.temp === 'Warm' || c.temp === 'Donker')) ||
      ((base.temp === 'Warm' || base.temp === 'Donker') && c.temp === 'Fris')
        ? 5
        : 0;
    const bridge = getSharedNotes(base, c).length === 1 ? 2.5 : 0;
    const score = wDiff * 1.5 + oppTemp + bridge;
    if (score > freshScore) {
      freshScore = score;
      fresh = c;
    }
  }

  const makeReason = (tier: LayeringTierResult['tier'], partner: Fragrance) => {
    const shared = getSharedNotes(base, partner);
    const sharedStr = shared.length > 0 ? `overlappende noten (${shared.join(', ')})` : 'complementaire structuur';
    if (tier === 'GOED') {
      return `Harmonieus op basis van ${sharedStr} en vergelijkbare concentratie/zwaarte.`;
    }
    if (tier === 'BETER') {
      return `Combineert ${base.concentration} met ${partner.concentration} (${getConcentrationStackLabel(base, partner)}) voor extra diepte en balans via ${sharedStr}.`;
    }
    if (tier === 'BEST') {
      return `Sterke segment-kruisbestuiving (${base.segment} × ${partner.segment}) met ${sharedStr}.`;
    }
    return `Experimenteel contrast tussen ${base.temp} en ${partner.temp} (${partner.notes.slice(0, 2).join(', ') || partner.concentration}).`;
  };

  const results: LayeringTierResult[] = [];
  if (good) {
    results.push({
      tier: 'GOED',
      subtitle: 'Veilige harmonie',
      color: 'emerald',
      partner: good,
      reason: makeReason('GOED', good),
      recommendationSource: 'scentlab_engine',
      protocol: buildSprayProtocol(base, good),
    });
  }
  if (better) {
    results.push({
      tier: 'BETER',
      subtitle: 'Complementaire diepte',
      color: 'cyan',
      partner: better,
      reason: makeReason('BETER', better),
      recommendationSource: 'scentlab_engine',
      protocol: buildSprayProtocol(base, better),
    });
  }
  if (best) {
    results.push({
      tier: 'BEST',
      subtitle: 'Sterkste synergie',
      color: 'amber',
      partner: best,
      reason: makeReason('BEST', best),
      recommendationSource: 'scentlab_engine',
      protocol: buildSprayProtocol(base, best),
    });
  }
  if (fresh) {
    results.push({
      tier: 'GLOEDNIEUW',
      subtitle: 'Experimenteel contrast',
      color: 'purple',
      partner: fresh,
      reason: makeReason('GLOEDNIEUW', fresh),
      recommendationSource: 'scentlab_engine',
      protocol: buildSprayProtocol(base, fresh),
    });
  }

  return results;
}

export function analyzeCombination(a: Fragrance, b: Fragrance): CombinationAnalysis {
  const sharedNotes = getSharedNotes(a, b);
  const complementaryNotes = Array.from(
    new Set([
      ...a.notes.filter((n) => !sharedNotes.includes(n)),
      ...b.notes.filter((n) => !sharedNotes.includes(n)),
    ])
  );

  const combinedAxes = combineOlfactoryAxes(a, b);
  const matchedGuideRule = matchExcelGuideRule(a, b);
  const concentrationRelation = getConcentrationStackLabel(a, b);
  const protocol = buildSprayProtocol(a, b);

  let intensityLabel = 'Onbekend (zwaartescore niet volledig in brongegevens)';
  if (a.heaviness !== null && b.heaviness !== null) {
    const avg = ((a.heaviness + b.heaviness) / 2).toFixed(1);
    const max = Math.max(a.heaviness, b.heaviness);
    intensityLabel =
      max >= 9
        ? `Hoog (${avg}/10 gemiddeld, piek ${max}/10 — beheerst doseren)`
        : max >= 7
        ? `Gemiddeld tot hoog (${avg}/10 gemiddeld)`
        : `Licht tot gemiddeld (${avg}/10 gemiddeld)`;
  }

  let expectedBalance = 'Onvoldoende nootgegevens om balans exact te berekenen; volg concentratierichtlijn.';
  if (a.heaviness !== null && b.heaviness !== null) {
    const diff = Math.abs(a.heaviness - b.heaviness);
    if (a.heaviness >= 8 && b.heaviness >= 8 && sharedNotes.length === 0) {
      expectedBalance = 'Risico op overbelasting: beide parfums zijn zwaar zonder gedeelde brugnoten.';
    } else if (diff >= 4) {
      expectedBalance = 'Hoog contrast: de lichtere/frissere laag geeft lucht aan de zwaardere basis.';
    } else if (sharedNotes.length >= 2) {
      expectedBalance = 'Stabiele, coherente balans door meerdere gedeelde brugnoten.';
    } else {
      expectedBalance = 'Evenwichtige combinatie tussen opening en basisontwikkeling.';
    }
  }

  const missingParts: string[] = [];
  if (a.notes.length === 0) missingParts.push(`${a.house} ${a.name} (geurnoten onbekend in Excel-bron)`);
  if (b.notes.length === 0) missingParts.push(`${b.house} ${b.name} (geurnoten onbekend in Excel-bron)`);

  const missingDataNotice =
    missingParts.length > 0
      ? `Ontbrekende gegevens niet verzonnen voor: ${missingParts.join(' & ')}.`
      : null;

  return {
    base: a,
    partner: b,
    sharedNotes,
    complementaryNotes,
    families: combinedAxes.families,
    combinedAxes,
    concentrationRelation,
    matchedGuideRule,
    expectedBalance,
    intensityLabel,
    protocol,
    missingDataNotice,
  };
}
