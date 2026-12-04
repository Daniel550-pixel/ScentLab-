import { LayeringRole } from './middleEastLayeringSystem';

export interface HeritageLineEntry {
  lineName: string;
  roleBadge: string;
  olfactoryLineage: string;
  inspirationContext: string;
  keyBottles: Array<{
    bottleId: string;
    label: string;
    layerRole?: LayeringRole;
    noteSummary: string;
  }>;
}

export interface HouseHeritageProfile {
  id: string;
  name: string;
  subtitle: string;
  origin: string;
  founded: string;
  accentColor: string;
  bottleIds: string[];
  houseDna: {
    overview: string;
    bottleArchitecture: string;
    oilPhilosophy: string;
    craftPillars: string[];
  };
  lineageMap: {
    summary: string;
    lines: HeritageLineEntry[];
  };
}

export const HOUSE_HERITAGE_ARCHIVE: HouseHeritageProfile[] = [
  {
    id: 'fragrance-world-french-avenue',
    name: 'Fragrance World & French Avenue',
    subtitle: 'Dubai Prestige Division · Gelaagde Gourmand & Extrait Architectuur',
    origin: 'Dubai, Verenigde Arabische Emiraten (UAE)',
    founded: 'Fragrance World (Dubai) · French Avenue Prestige Line',
    accentColor: '#d4af37',
    bottleIds: ['fa-liquid-brun', 'fa-royal-blend-sequoia', 'fa-vulcan-feu'],
    houseDna: {
      overview:
        'Fragrance World opereert vanuit Dubai als een van de prominente UAE-parfumhuizen en positioneert French Avenue als zijn luxe, zwaardere prestigelijn met nadruk op rijke harsen, boozy extracten en uitgesproken flaconontwerp.',
      bottleArchitecture:
        'Zwaar dikbodemig apothekersglas (Liquid Brun), gefacetteerd cognac-karafkristal met gouden medaillon (Royal Blend Séquoia) en sculpturaal vulkaan-reliëf met metaal-schubben (Vulcan Feu).',
      oilPhilosophy:
        'Hoge olieconcentraties (EDP tot Extrait de Parfum) waarin bourbon vanille, praliné, kaneel en cognac-akkoorden thermisch langzaam vrijkomen op de huid—ideaal als Base-Heavy Anchor.',
      craftPillars: [
        'French Avenue richt zich specifiek op diepe Extrait- en parfum-extracties met lange dry-down.',
        'Sterke balans tussen dessert-warmte (praliné, vanille) en opvallende fruitige of kruidige top-accents.',
        'Direct ontworpen voor koele avonden en gelaagde combinaties met scherpe citrus-lifts.',
      ],
    },
    lineageMap: {
      summary:
        'Binnen ScentLab vervult French Avenue zowel zware winterankers (Royal Blend & Liquid Brun) als expressieve mango-gember lifts (Vulcan-serie).',
      lines: [
        {
          lineName: 'Liquid Brun · Apothecary Gourmand',
          roleBadge: 'Base-Heavy Anchor · EDP',
          olfactoryLineage:
            'Moderne Frans-Oosterse vanille-specerijen signatuur rondom bourbon vanille, kaneel, kardemom, praliné en guaiachout.',
          inspirationContext:
            'Geïnspireerd door hooggewaardeerde niche bourbon-vanille composities (zoals Althaïr-stijl structuren), vertaald naar een diep koper-amber profiel met hoge warmte-projectie.',
          keyBottles: [
            {
              bottleId: 'fa-liquid-brun',
              label: 'Liquid Brun (EDP)',
              layerRole: 'base_anchor',
              noteSummary: 'Bourbon vanille · Kaneel · Kardemom · Praliné · Guaiachout',
            },
          ],
        },
        {
          lineName: 'Royal Blend Line · Cognac Carafe Series',
          roleBadge: 'Base-Heavy Anchor · Extrait',
          olfactoryLineage:
            'Boozy cognac-karaf dynastie waar diepe eikenmos- en sandelhoutbases samensmelten met donker fruit en praliné.',
          inspirationContext:
            'Royal Blend Séquoia bouwt voort op klassieke cognac-praliné creaties en voegt framboos-diepte en geconcentreerde Extrait-kracht toe.',
          keyBottles: [
            {
              bottleId: 'fa-royal-blend-sequoia',
              label: 'Royal Blend Séquoia (Extrait)',
              layerRole: 'base_anchor',
              noteSummary: 'Boozy cognac · Framboos · Praliné · Eikenmos · Sandelhout',
            },
          ],
        },
        {
          lineName: 'Vulcan Series · Mineral & Tropical Fire',
          roleBadge: 'Top-Lift · EDP',
          olfactoryLineage:
            'Vulkanisch contrast tussen sappige mango, scherpe verse gember en een schone hout-amber ruggengraat.',
          inspirationContext:
            'Ontwikkeld als hoog-contrast tegenhanger binnen moderne niche mango-gember interpretaties; tilt donkere harsbases direct op zonder stroperig te worden.',
          keyBottles: [
            {
              bottleId: 'fa-vulcan-feu',
              label: 'Vulcan Feu (EDP)',
              layerRole: 'top_lift',
              noteSummary: 'Sappige mango · Scherpe gember · Citrus · Hout-amber',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'lattafa-maison-alhambra',
    name: 'Lattafa Perfumes & Maison Alhambra',
    subtitle: 'UAE Heritage Powerhouse · Mainline Icons vs. Alhambra Lift Division',
    origin: 'Dubai, Verenigde Arabische Emiraten (UAE)',
    founded: 'Opgericht in 1980 door Sheikh Shahid Ahmad',
    accentColor: '#c2410c',
    bottleIds: ['lattafa-khamrah-qahwa', 'lattafa-asad-bourbon', 'alhambra-jean-lowe-azure'],
    houseDna: {
      overview:
        'Lattafa Perfumes werd in 1980 in Dubai opgericht door Sheikh Shahid Ahmad en groeide uit tot een van de grootste parfumhuizen van de Golfregio. Maison Alhambra fungeert als Lattafa’s gespecialiseerde zusterlijn gericht op klassieke en moderne Europese niche-interpretaties.',
      bottleArchitecture:
        'Van de zwaar gefacetteerde kristallen tumbler van Khamrah Qahwa en het gepantserde zwart-gouden reliëf van Asad Bourbon tot de minimalistische kobaltblauwe apothekerscilinder van Jean Lowe Azure.',
      oilPhilosophy:
        'Lattafa Mainline & Pride leggen de nadruk op rijke Midden-Oosterse gastvrijheid—gebrande Arabica-koffie (Qahwa), dadels, benzoë en gekruide bourbon—terwijl Maison Alhambra sprankelende citrus en schone ambroxan/ambergris aanlevert.',
      craftPillars: [
        'Twee complementaire divisies onder één UAE-paraplu: warme Lattafa-ankers en frisse Alhambra-lifts.',
        'Khamrah Qahwa verbindt traditionele Arabische gahwa-koffiecultuur met moderne kaneel-tonka parfumerie.',
        'Maison Alhambra’s Jean Lowe-reeks levert heldere, draagbare contrastlagen voor overdag en kantoor.',
      ],
    },
    lineageMap: {
      summary:
        'De perfecte interne synergie binnen één huis: zware Lattafa-bases (Qahwa & Asad Bourbon) gekoppeld aan de kristalheldere Jean Lowe citrus-gember lift.',
      lines: [
        {
          lineName: 'Khamrah Collection · Qahwa Edition',
          roleBadge: 'Base-Heavy Anchor · EDP',
          olfactoryLineage:
            'Khamrah Qahwa voegt diepe gebrande Arabica-koffie en kardemom-karakter toe aan het bekende dadels-kaneel-benzoë DNA.',
          inspirationContext:
            'Geïnspireerd door warme Arabische koffiehospitaliteit ("Qahwa"), waardoor zoete harsen een bittere, rookachtige spanning krijgen die uitstekend combineert met mandarijn of thee.',
          keyBottles: [
            {
              bottleId: 'lattafa-khamrah-qahwa',
              label: 'Khamrah Qahwa (EDP)',
              layerRole: 'base_anchor',
              noteSummary: 'Gebrande koffie · Kaneel · Dadels · Tonka · Benzoë',
            },
          ],
        },
        {
          lineName: 'Asad Line · Armored Spice & Bourbon',
          roleBadge: 'Base-Heavy Anchor · EDP',
          olfactoryLineage:
            'Een directe, gestructureerde amber-kruidenlijn waarin warme bourbon-vanille en droge houtsoorten voor langdurige projectie zorgen.',
          inspirationContext:
            'Asad Bourbon verfijnt het kruidige Asad-profiel richting romigere bourbon-vanille en zachter amberhout—ideaal als drager onder scherpe citrus-lifts.',
          keyBottles: [
            {
              bottleId: 'lattafa-asad-bourbon',
              label: 'Asad Bourbon (EDP)',
              layerRole: 'base_anchor',
              noteSummary: 'Gekruide zoete amber · Bourbon vanille · Warm hout',
            },
          ],
        },
        {
          lineName: 'Maison Alhambra · Jean Lowe Series',
          roleBadge: 'Top-Lift · EDP',
          olfactoryLineage:
            'Schone apothekerslijn geïnspireerd door zonovergoten Californische en Mediterrane citrus-ambergris studies.',
          inspirationContext:
            'Jean Lowe Azure richt zich op sappige mandarijn, bergamot en snijdende verse gember over minerale ambergris—speciaal geselecteerd als snijmes door zoete winterbases.',
          keyBottles: [
            {
              bottleId: 'alhambra-jean-lowe-azure',
              label: 'Jean Lowe Azure (EDP)',
              layerRole: 'top_lift',
              noteSummary: 'Mandarijn · Bergamot · Scherpe gember · Ambergris',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'arabiyat-prestige',
    name: 'Arabiyat Prestige (My Perfumes Group)',
    subtitle: 'Dubai Modern Craft · Architecturale Thee-, Ambroxan- & Extrait-Signatuur',
    origin: 'Dubai, Verenigde Arabische Emiraten (UAE)',
    founded: 'My Perfumes Group opgericht in 1993 in Dubai',
    accentColor: '#38bdf8',
    bottleIds: ['arabiyat-marwa'],
    houseDna: {
      overview:
        'Arabiyat Prestige is de hedendaagse vlaggenschiplijn van My Perfumes Group, in 1993 opgericht in Dubai. Het huis combineert traditionele Arabische grondstoffen met strakke, Frans-moderne transparantie en hoge zuiverheid.',
      bottleArchitecture:
        'Zware, rechtlijnige glazen monolietflacons met geborsteld champagne-goud en zilveren kraagwerk (Marwa) die architecturale precisie uitstralen in plaats van barokke versiering.',
      oilPhilosophy:
        'Focus op langdurige diffusie zonder overweldigend gewicht: zwarte theeblaadjes, frisse gemberwortel en hoogwaardig ambroxan blijven urenlang helder tussen zwaardere lagen zweven.',
      craftPillars: [
        'Onderdeel van My Perfumes Group (sinds 1993 een pijler in de Dubai-parfumindustrie).',
        'Arabiyat Prestige-releases en extraits bieden schone, moderne overgangen tussen daglicht en avond.',
        'Marwa brengt zuurstof en thee-structuur in elke Base-Heavy layering-combinatie.',
      ],
    },
    lineageMap: {
      summary:
        'De architecturale "luchtlaag" van het systeem: zwarte thee, gember en bergamot over een transparant ambroxan-kader.',
      lines: [
        {
          lineName: 'Arabiyat Prestige · Marwa & Modern Extraits',
          roleBadge: 'Top-Lift · EDP',
          olfactoryLineage:
            'Luchtige thee-citrus architectuur waarin zwarte thee, sprankelende bergamot en pittige gember rusten op helder ambroxan.',
          inspirationContext:
            'Sluit aan bij hedendaagse luxe thee-ambroxan creaties (Imagination-richting), uitgevoerd met eigen Midden-Oosterse duurzaamheid zodat hij 7–9 uur standhoudt naast zware extraits.',
          keyBottles: [
            {
              bottleId: 'arabiyat-marwa',
              label: 'Marwa (EDP)',
              layerRole: 'top_lift',
              noteSummary: 'Zwarte thee · Gember · Bergamot · Helder ambroxan',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'european-everyday-classics',
    name: 'European Everyday Classics',
    subtitle: 'Dagelijkse Rotatie & Benchmark · Hugo Boss, Coach & La Rive',
    origin: 'Europa & VS (Duitsland · New York · Polen)',
    founded: 'Toegankelijke Designer- & Daily Rotation Referenties',
    accentColor: '#22c55e',
    bottleIds: ['boss-limited', 'coach-green', 'larive-extreme', 'larive-heroic'],
    houseDna: {
      overview:
        'De huidige dagelijkse rotatie vormt het praktische referentiekader naast de Midden-Oosterse layering-architectuur. Deze vier flacons bieden herkenbare Europese lichtheid, kantoorveilige frisheid en snelle contrast-opties.',
      bottleArchitecture:
        'Geborsteld donker gunmetal-zilver cilinder (Boss Bottled Limited), bosgroene afgeronde Coach-flacon met turnlock-verstuiver (Coach Green) en strakke rookglas/marine flacons (La Rive).',
      oilPhilosophy:
        'Lichtere concentraties (EDT tot toegankelijke EDP) die minder thermische warmte vragen dan UAE-extraits en daarom ideaal zijn voor snelle overdag-rotatie of om zware bases iets terug te schroeven.',
      craftPillars: [
        'Direct togglebaar binnen het 4D Layering Studio-overzicht voor zij-aan-zij vergelijking.',
        'La Rive Extreme Story & Coach Green leveren directe kantoorfrisheid bovenop warme bases.',
        'Boss Bottled Limited & La Rive Heroic Man fungeren als lichte warme alledaagse ankers.',
      ],
    },
    lineageMap: {
      summary:
        'Vier bekende dagelijkse dragers die als brug dienen tussen klassieke designer-rotatie en de diepe Base-Heavy + Top-Lift filosofie.',
      lines: [
        {
          lineName: 'Hugo Boss & La Rive Warm Rotation',
          roleBadge: 'Everyday Warm Anchors · EDP',
          olfactoryLineage:
            'Appel-kaneel-sandelhout (Boss Bottled Limited) en gekruide kastanje-vanille (La Rive Heroic Man).',
          inspirationContext:
            'Bieden een laagdrempelige, vertrouwde warme kern wanneer een zwaar Midden-Oosters extrait zoals Royal Blend of Qahwa te intens is voor overdag.',
          keyBottles: [
            {
              bottleId: 'boss-limited',
              label: 'Boss Bottled Limited (EDP)',
              layerRole: 'base_anchor',
              noteSummary: 'Appel · Kaneel · Sandelhout · Vanille · Hout',
            },
            {
              bottleId: 'larive-heroic',
              label: 'Heroic Man (EDP)',
              layerRole: 'base_anchor',
              noteSummary: 'Kastanje · Vanille · Kardemom · Roze peper · Amber',
            },
          ],
        },
        {
          lineName: 'Coach & La Rive Fresh Rotation',
          roleBadge: 'Everyday Crisp Lifts · EDT / EDP',
          olfactoryLineage:
            'Sappige kiwi-bergamot-rozemarijn (Coach Green) en rechtlijnige bergamot-peper-ambroxan (Extreme Story).',
          inspirationContext:
            'Snelle, energieke openingssprays om een warme kastanje- of bourbon-vanille basis direct frisser en alledaagser te maken.',
          keyBottles: [
            {
              bottleId: 'coach-green',
              label: 'Coach Green (EDT)',
              layerRole: 'top_lift',
              noteSummary: 'Kiwi · Bergamot · Rozemarijn · Cederhout · Eikenmos',
            },
            {
              bottleId: 'larive-extreme',
              label: 'Extreme Story (EDP)',
              layerRole: 'top_lift',
              noteSummary: 'Bergamot · Peper · Ambroxan · Lavendel · Cederhout',
            },
          ],
        },
      ],
    },
  },
];
