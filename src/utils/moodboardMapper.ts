import { Fragrance, MoodboardBackdropKey, MoodboardImpression } from '../types/fragrance';
import { analyzeOlfactoryAxes, combineOlfactoryAxes, getNoteMeta } from './layeringEngine';

export interface BackdropAsset {
  key: MoodboardBackdropKey;
  label: string;
  imagePath: string;
  fallbackGradient: string;
  accentHex: string;
}

export const MOODBOARD_BACKDROPS: Record<MoodboardBackdropKey, BackdropAsset> = {
  fresh_citrus: {
    key: 'fresh_citrus',
    label: 'Mineraal & Citrusmist',
    imagePath: '/src/assets/images/mood_fresh_citrus_1795964453235.jpg',
    fallbackGradient: 'linear-gradient(135deg, #082032 0%, #0F3443 50%, #07090E 100%)',
    accentHex: '#38BDF8',
  },
  warm_amber: {
    key: 'warm_amber',
    label: 'Gouden Amber & Kruiden',
    imagePath: '/src/assets/images/mood_warm_amber_1795964455183.jpg',
    fallbackGradient: 'linear-gradient(135deg, #2C1810 0%, #5B2A14 45%, #07090E 100%)',
    accentHex: '#F59E0B',
  },
  dark_oud_leather: {
    key: 'dark_oud_leather',
    label: 'Rook, Oud & Zwart Leer',
    imagePath: '/src/assets/images/mood_dark_oud_leather_1795964455188.jpg',
    fallbackGradient: 'linear-gradient(135deg, #1A1423 0%, #2B1D2E 45%, #07090E 100%)',
    accentHex: '#A855F7',
  },
  woody_green: {
    key: 'woody_green',
    label: 'Mos, Ceder & Kardemom',
    imagePath: '/src/assets/images/mood_woody_green_1795964455553.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0D261C 0%, #173F30 45%, #07090E 100%)',
    accentHex: '#10B981',
  },
};

export function selectBackdropKey(base: Fragrance, partner: Fragrance | null): MoodboardBackdropKey {
  const combinedNotes = partner
    ? [...base.notes, ...partner.notes].map((n) => n.toLowerCase())
    : base.notes.map((n) => n.toLowerCase());

  const joined = combinedNotes.join(' ');
  const axes = partner ? combineOlfactoryAxes(base, partner) : analyzeOlfactoryAxes(base);

  if (
    joined.includes('oud') ||
    joined.includes('leer') ||
    joined.includes('wierook') ||
    joined.includes('tabak') ||
    (axes.known && (axes.donkerte ?? 0) >= 6)
  ) {
    return 'dark_oud_leather';
  }

  if (
    joined.includes('eikenmos') ||
    joined.includes('ceder') ||
    joined.includes('kiwi') ||
    joined.includes('berk') ||
    joined.includes('vetiver')
  ) {
    return 'woody_green';
  }

  if (
    joined.includes('vanille') ||
    joined.includes('amber') ||
    joined.includes('koffie') ||
    joined.includes('kaneel') ||
    joined.includes('kers') ||
    base.temp === 'Warm'
  ) {
    return 'warm_amber';
  }

  if (
    joined.includes('bergamot') ||
    joined.includes('citroen') ||
    joined.includes('zeezout') ||
    joined.includes('grapefruit') ||
    base.temp === 'Fris'
  ) {
    return 'fresh_citrus';
  }

  if (base.temp === 'Donker') return 'dark_oud_leather';
  return 'warm_amber';
}

export function buildLocalMoodboard(
  base: Fragrance,
  partner: Fragrance | null
): MoodboardImpression {
  const backdropKey = selectBackdropKey(base, partner);
  const asset = MOODBOARD_BACKDROPS[backdropKey];

  const notes = partner
    ? Array.from(new Set([...base.notes, ...partner.notes]))
    : base.notes;

  const paletteSet = new Set<string>([base.tint, asset.accentHex]);
  if (partner?.tint) paletteSet.add(partner.tint);
  notes.slice(0, 4).forEach((n, idx) => paletteSet.add(getNoteMeta(n, idx).color));
  const colorPalette = Array.from(paletteSet).slice(0, 4);
  while (colorPalette.length < 4) {
    colorPalette.push('#334155');
  }

  const descriptorByKey: Record<
    MoodboardBackdropKey,
    { title: string; lighting: string; textures: string[]; summaryPrefix: string }
  > = {
    fresh_citrus: {
      title: 'Koele Mist & Citrusglans',
      lighting: 'Helder koel strijklicht met lichte reflectie',
      textures: ['Natte zwarte leisteen', 'Fijne mineraalnevel', 'Gekoeld glas'],
      summaryPrefix: 'Frisse, luchtige sfeer met nadruk op heldere opening en zuivere projectie.',
    },
    warm_amber: {
      title: 'Gouden Hars & Avondgloed',
      lighting: 'Warm clair-obscur met diepe gouden accenten',
      textures: ['Ruwe donkere travertin', 'Transparante amberhars', 'Geroosterde specerijen'],
      summaryPrefix: 'Warme, omhullende diepte waarbij harsachtige en zoete elementen samenkomen.',
    },
    dark_oud_leather: {
      title: 'Gerookt Hout & Zwart Leer',
      lighting: 'Gedempt bronzen randlicht tegen diep obsidiaan',
      textures: ['Mat zwart nerfleder', 'Verkoolde oudhout-splinters', 'Fijne wierooksluier'],
      summaryPrefix: 'Intense, donkere signatuur met krachtige textuur en langdurig geurspoor.',
    },
    woody_green: {
      title: 'Vochtig Mos & Bosbast',
      lighting: 'Diffuus koel daglicht door donker gebladerte',
      textures: ['Vochtig eikenmos', 'Vers geschaafd cederhout', 'Natte basaltsteen'],
      summaryPrefix: 'Aardse, aromatische balans tussen frisse opening en droge houtstructuur.',
    },
  };

  const preset = descriptorByKey[backdropKey];
  const noteContext =
    notes.length > 0
      ? `Opgebouwd rond de bekende geurnoten (${notes.slice(0, 5).join(', ')}).`
      : 'Geurnoten ontbreken in het bronbestand; sfeer bepaald op basis van concentratie en segment.';

  return {
    backdropKey,
    title: partner ? `${preset.title} (${base.name} × ${partner.name})` : preset.title,
    atmosphereSummary: `${preset.summaryPrefix} ${noteContext}`,
    lightingMood: preset.lighting,
    materialTextures: preset.textures,
    occasionAndTime:
      base.season || base.matrixSeason || 'Moment onbekend in brongegevens',
    colorPalette,
    provenanceNote:
      notes.length > 0
        ? 'Lokale sfeermapping op basis van geverifieerde database-noten en vloeistoftint.'
        : 'Lokale sfeermapping op basis van concentratieniveau (geen noten verzonnen).',
    source: 'local',
  };
}
