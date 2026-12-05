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
    id: 'mykonos-extrait-archive',
    name: 'Mykonos Extrait Archive',
    subtitle: '10 Extraits de Parfum · Niche Inspiration DNA & Layering Architecture',
    origin: 'Boutique Atelier · Extrait Division',
    founded: 'Hooggeconcentreerde Niche-Interpretaties (Extrait de Parfum)',
    accentColor: '#38bdf8',
    bottleIds: [
      'mykonos-inception',
      'mykonos-sorrento',
      'mykonos-slow-living',
      'mykonos-dreamscape',
      'mykonos-glitch',
      'mykonos-empire',
      'mykonos-on-the-rocks',
      'mykonos-reflection',
      'mykonos-bonfire-vanilla',
      'mykonos-untamed',
    ],
    houseDna: {
      overview:
        'De Mykonos Extrait-lijn vertaalt iconische niche-profielen naar duurzame Extrait de Parfum concentraties (4/4 gewicht). Ideaal voor directe Base-Heavy + Top-Lift combinaties zonder snel vervliegende openingen.',
      bottleArchitecture:
        'Strakke architecturale kristalflacons met minimalistische witte labels voor frisse citrus-lifts en donkergekleurde/amber kubussen voor warme vanille- en rook-extraits.',
      oilPhilosophy:
        'Iedere release wordt geclassificeerd op nootstructuur, concentratiegewicht en layering-rol—los van klassieke retail-genderlabels.',
      craftPillars: [
        '8 frisse of aromatische Top-Lifts en Bridges met Extrait-duurzaamheid (o.a. Inception, Sorrento, Dreamscape).',
        '2 diepe Base Anchors (On The Rocks & Bonfire Vanilla) als directe ankers in koud weer.',
        'Directe 1-op-1 DNA-koppeling naar Louis Vuitton, Sospiro, Creed, PDM en Maison Margiela.',
      ],
    },
    lineageMap: {
      summary:
        'Alle 10 Mykonos Extraits geordend op niche-inspiratie, dominante geurnoten en exacte rol binnen ScentLab.',
      lines: [
        {
          lineName: 'Citrus, Thee & Tropische Top-Lifts (Extrait)',
          roleBadge: 'Top-Lift & Bridge · Extrait',
          olfactoryLineage:
            'Heldere citrus, gember, zwarte thee, mango en marien-kokosnoot akkoorden op hoge olieconcentratie.',
          inspirationContext:
            'Inception (LV Imagination), Sorrento (Sospiro Vibrato), Slow Living (MFK Petit Matin), Dreamscape (SHL God of Fire), Glitch (Creed Aventus / Roja Elysium), Empire/Imperium (Creed VIW / LV Afternoon Swim), Reflection (LV Symphony), Untamed (Byredo Bal d’Afrique).',
          keyBottles: [
            { bottleId: 'mykonos-inception', label: 'Inception (Extrait · → LV Imagination)', layerRole: 'top_lift', noteSummary: 'Citroen · Bergamot · Gember · Zwarte thee · Ambroxan' },
            { bottleId: 'mykonos-sorrento', label: 'Sorrento (Extrait · → Sospiro Vibrato)', layerRole: 'top_lift', noteSummary: 'Grapefruit · Bergamot · Gember · Magnolia · Muskus' },
            { bottleId: 'mykonos-slow-living', label: 'Slow Living (Extrait · → MFK Petit Matin)', layerRole: 'top_lift', noteSummary: 'Citroen · Oranjebloesem · Lavendel · Ambroxan' },
            { bottleId: 'mykonos-dreamscape', label: 'Dreamscape (Extrait · → SHL God of Fire)', layerRole: 'top_lift', noteSummary: 'Mango · Gember · Citroen · Jasmijn · Oud · Amber' },
            { bottleId: 'mykonos-glitch', label: 'Glitch (Extrait · → Aventus / Elysium)', layerRole: 'top_lift', noteSummary: 'Ananas · Grapefruit · Berk · Vetiver · Ambergris' },
            { bottleId: 'mykonos-empire', label: 'Empire / Imperium (Extrait · → VIW / Afternoon Swim)', layerRole: 'top_lift', noteSummary: 'Limoen · Kokosnoot · Mandarijn · Ambergris' },
            { bottleId: 'mykonos-reflection', label: 'Reflection / Elixir (Extrait · → LV Symphony)', layerRole: 'top_lift', noteSummary: 'Grapefruit · Bergamot · Gember · Witte muskus' },
            { bottleId: 'mykonos-untamed', label: "Untamed (Extrait · → Byredo Bal d'Afrique)", layerRole: 'top_lift', noteSummary: 'Bergamot · Marigold · Viooltjesblad · Vetiver' },
          ],
        },
        {
          lineName: 'Warm Bourbon & Smoky Vanilla Anchors (Extrait)',
          roleBadge: 'Base-Heavy Anchor · Extrait',
          olfactoryLineage:
            'Diepe bourbon vanille, geroosterde kastanje, guaiachout en praliné met 12+ uur huidhechting.',
          inspirationContext:
            'On The Rocks (Parfums de Marly Althaïr DNA) & Bonfire Vanilla (Maison Margiela By the Fireplace DNA).',
          keyBottles: [
            { bottleId: 'mykonos-on-the-rocks', label: 'On The Rocks (Extrait · → PDM Althaïr)', layerRole: 'base_anchor', noteSummary: 'Bourbon vanille · Kaneel · Kardemom · Praliné · Guaiachout' },
            { bottleId: 'mykonos-bonfire-vanilla', label: 'Bonfire Vanilla (Extrait · → By the Fireplace)', layerRole: 'base_anchor', noteSummary: 'Kastanjehout · Vanille · Rook · Kruidnagel · Kasjmierhout' },
          ],
        },
      ],
    },
  },
  {
    id: 'afnan-notino-archive',
    name: 'Afnan Perfumes (Notino Archive)',
    subtitle: 'UAE Craft Archive · Supremacy, Turathi, Rare, 9PM & Musk Series',
    origin: 'Dubai, Verenigde Arabische Emiraten (UAE)',
    founded: 'Afnan Perfumes · Opgericht in 2007 door Imran Fazlani',
    accentColor: '#eab308',
    bottleIds: [
      'afnan-rare-reef',
      'afnan-historic-sahara',
      'afnan-stardust',
      'afnan-rare-carbon',
      'afnan-9pm',
      'afnan-9pm-elixir',
      'afnan-9pm-rebel',
      'afnan-turathi-electric',
      'afnan-turathi-blue',
      'afnan-supremacy-silver',
      'matrix-base-39-afnan-supremacy-not-only-intense',
      'afnan-9am-dive',
      'matrix-base-38-afnan-supremacy-collector-s-edition',
      'afnan-turathi-homme',
      'afnan-modest-une',
      'afnan-tobacco-rush',
      'afnan-supremacy-in-oud',
      'afnan-supremacy-incense',
      'afnan-supremacy-in-heaven',
      'afnan-supremacy-noir',
      'afnan-tribute',
      'afnan-ornament',
      'afnan-portrait-abstract',
      'afnan-souvenir-desert-rose',
      'afnan-oud-rising',
      'afnan-inara-white',
      'afnan-musk-abiyad',
      'afnan-pure-musk',
      'afnan-dehn-al-oudh-abiyad',
      'afnan-abiyad-mukhallat',
      'afnan-fakhar-al-jamal',
      'afnan-sandal-abiyad',
      'afnan-silver-musk',
    ],
    houseDna: {
      overview:
        'Afnan Perfumes (sinds 2007) staat bekend om strakke oliezuiverheid en brede diversiteit: van frisse Extrait-lifts (Rare Reef) en Tygar-citrus (Turathi Homme Blue) tot diepe Althaïr- en Ombré Leather-structuren.',
      bottleArchitecture:
        'Metalen medaillons in de Supremacy-dynastie, Art-Deco gefacetteerde bogen in Turathi, zware gesculpteerde Rare-flacons en minimalistische zilver/goud 9PM-blokken.',
      oilPhilosophy:
        'Hoge projectie-efficiëntie met veel aandacht voor natuurlijke bergamot, zwarte bes, vijg en droge ambroxan-basissen.',
      craftPillars: [
        '12 kernreleases incl. Rare Reef, Historic Sahara, Stardust, Rare Carbon, 9 PM serie, Turathi Blue & Supremacy.',
        '20 aanvullende archiefreleases variërend van witte muskus-oliën (Musk Abiyad) tot wierook- en tabakcomposities.',
        'Direct selecteerbaar als Base Anchor of Top-Lift in het Layering Studio.',
      ],
    },
    lineageMap: {
      summary:
        'Volledig Notino-archief van Afnan onderverdeeld in moderne Extrait/EDP-lifts en diepe specerijen/leer-ankers.',
      lines: [
        {
          lineName: 'Rare, Historic & Turathi Series',
          roleBadge: 'Extrait & EDP Archive',
          olfactoryLineage:
            'Groene vijg-citrus (Rare Reef), PDM Althaïr bourbon-vanille (Historic Sahara), Bvlgari Tygar grapefruit (Turathi Homme Blue) en leer-viooltje (Rare Carbon).',
          inspirationContext:
            'De moderne Afnan-pijler voor zowel frisse grapefruit/groene lifts als rijke vanille- en leerankers.',
          keyBottles: [
            { bottleId: 'afnan-rare-reef', label: 'Rare Reef (Extrait · Green/Fruity)', layerRole: 'top_lift', noteSummary: 'Groene noten · Citrus · Vijg · Zeewater · Gember' },
            { bottleId: 'afnan-historic-sahara', label: 'Historic Sahara (Extrait · PDM Althaïr DNA)', layerRole: 'base_anchor', noteSummary: 'Bourbon vanille · Kaneel · Kardemom · Praliné' },
            { bottleId: 'afnan-stardust', label: 'Stardust (Extrait)', layerRole: 'base_anchor', noteSummary: 'Mandarijn · Gember · Saffraan · Vanille · Amberhout' },
            { bottleId: 'afnan-rare-carbon', label: 'Rare Carbon (EDP · Ombré Leather DNA)', layerRole: 'base_anchor', noteSummary: 'Leer · Viooltjesblad · Nootmuskaat · Oud · Vetiver' },
            { bottleId: 'afnan-turathi-blue', label: 'Turathi Homme Blue (EDP · Tygar DNA)', layerRole: 'top_lift', noteSummary: 'Grapefruit · Bergamot · Gember · Ambergris' },
            { bottleId: 'afnan-turathi-electric', label: 'Turathi Electric (EDP)', layerRole: 'top_lift', noteSummary: 'Peer · Grapefruit · Appel · Gember · Amber' },
          ],
        },
        {
          lineName: 'Supremacy, 9PM & Archive Classics',
          roleBadge: 'Full Catalog Index',
          olfactoryLineage:
            'Chypre-rook (Supremacy Silver / NOI / Collector’s Edition), appel-vanille (9 PM / Rebel / Elixir) en traditionele UAE muskus/oud-architectuur.',
          inspirationContext:
            'Omvat de complete Supremacy-lijn (In Oud, Incense, In Heaven, Noir) naast 9 AM Dive, Modest Une, Tobacco Rush en de Abiyad-muskuscollectie.',
          keyBottles: [
            { bottleId: 'afnan-supremacy-silver', label: 'Supremacy Silver (EDP)', layerRole: 'top_lift', noteSummary: 'Ananas · Zwarte bes · Bergamot · Berk · Eikenmos' },
            { bottleId: 'matrix-base-39-afnan-supremacy-not-only-intense', label: 'Supremacy Not Only Intense (Extrait)', layerRole: 'base_anchor', noteSummary: 'Zwarte bes · Bergamot · Eikenmos · Patchouli · Saffraan' },
            { bottleId: 'afnan-9pm', label: '9 PM (EDP)', layerRole: 'base_anchor', noteSummary: 'Appel · Kaneel · Lavendel · Vanille · Tonkaboon' },
            { bottleId: 'afnan-9am-dive', label: '9 AM Dive (EDP)', layerRole: 'top_lift', noteSummary: 'Citroen · Munt · Roze peper · Wierook · Cederhout' },
            { bottleId: 'afnan-tobacco-rush', label: 'Tobacco Rush (EDP)', layerRole: 'base_anchor', noteSummary: 'Tabak · Kruiden · Hout · Amber · Oud' },
            { bottleId: 'afnan-supremacy-in-heaven', label: 'Supremacy In Heaven (EDP)', layerRole: 'top_lift', noteSummary: 'Mandarijn · Bergamot · Zwarte thee · Zwarte bes · Muskus' },
          ],
        },
      ],
    },
  },
  {
    id: 'european-everyday-classics',
    name: 'Owned Bench & Designer Rotation',
    subtitle: 'Persoonlijke Kerncollectie · JPG, Coach, Hugo Boss & La Rive',
    origin: 'Europa & VS (Parijs · Duitsland · New York · Polen)',
    founded: 'Persoonlijke Basiscollectie & Huidchemie Benchmarks',
    accentColor: '#22c55e',
    bottleIds: [
      'jpg-paradise-garden',
      'matrix-base-7-jean-paul-gaultier-le-male-elixir',
      'coach-green',
      'boss-limited',
      'larive-extreme',
      'larive-heroic',
      'larive-aqua',
    ],
    houseDna: {
      overview:
        'Jouw eigen geijkt instrumentarium van 7 flessen in actief bezit. Van extreem sterke groene vijg-huidchemie (JPG Le Beau Paradise Garden) en krachtige honing-tabak (Le Male Elixir) tot alledaagse rotatieklassiekers.',
      bottleArchitecture:
        'Sculpturale smaragdgroene en gouden JPG-torso’s, geborstelde gunmetal Boss-flacon, Coach-kiezelglas en La Rive dagelijkse flacons.',
      oilPhilosophy:
        'Groene, kruidige en houtachtige DNA’s (Coach Green, Paradise Garden) projecteren bovengemiddeld lang op jouw huid; zware zoete elixers kunnen scherp gecontrasteerd worden met vetiver of citrus.',
      craftPillars: [
        'JPG Le Beau Paradise Garden geldt als referentiepunt voor bovengemiddelde huidchemie-projectie.',
        'Coach Green en La Rive Aqua bieden suikervrije groene/mariene lifts voor overdag.',
        'JPG Le Male Elixir fungeert als direct beschikbaar Base-Heavy Anchor uit eigen collectie.',
      ],
    },
    lineageMap: {
      summary:
        'Alle 7 flessen uit jouw eigen plank, geclassificeerd op daadwerkelijke layering-rol.',
      lines: [
        {
          lineName: 'Own Collection Anchors & Bridges',
          roleBadge: 'Owned · Base & Bridge',
          olfactoryLineage:
            'Honing-tabak-tonka (Le Male Elixir), appel-kaneel (Boss Bottled Limited), kastanje-amber (Heroic Man) en minerale ambroxan (Extreme Story).',
          inspirationContext:
            'Direct inzetbaar als warme basis of bruglaag onder elke frisse lift.',
          keyBottles: [
            { bottleId: 'matrix-base-7-jean-paul-gaultier-le-male-elixir', label: 'JPG Le Male Elixir (Elixir)', layerRole: 'base_anchor', noteSummary: 'Honing · Tabak · Vanille · Munt · Tonkaboon' },
            { bottleId: 'boss-limited', label: 'Boss Bottled Limited (EDP)', layerRole: 'base_anchor', noteSummary: 'Appel · Kaneel · Sandelhout · Vanille · Hout' },
            { bottleId: 'larive-heroic', label: 'La Rive Heroic Man (EDP)', layerRole: 'base_anchor', noteSummary: 'Kastanje · Vanille · Kardemom · Roze peper' },
            { bottleId: 'larive-extreme', label: 'La Rive Extreme Story (EDP)', layerRole: 'top_lift', noteSummary: 'Bergamot · Peper · Ambroxan · Lavendel' },
          ],
        },
        {
          lineName: 'Own Collection Green & Marine Top-Lifts',
          roleBadge: 'Owned · High Skin Chemistry',
          olfactoryLineage:
            'Groene vijg-zeewater-sandelhout (Paradise Garden), kiwi-rozemarijn-eikenmos (Coach Green) en citrus-basilicum (La Rive Aqua).',
          inspirationContext:
            'Bewezen hoog rendement op jouw huidchemie als solo-signatuur of verfrissende toplaag.',
          keyBottles: [
            { bottleId: 'jpg-paradise-garden', label: 'JPG Le Beau Paradise Garden (EDP)', layerRole: 'top_lift', noteSummary: 'Groene vijg · Kokosnoot · Zeewater · Sandelhout' },
            { bottleId: 'coach-green', label: 'Coach Green (EDT)', layerRole: 'top_lift', noteSummary: 'Kiwi · Bergamot · Rozemarijn · Cederhout · Eikenmos' },
            { bottleId: 'larive-aqua', label: 'La Rive Aqua (EDT)', layerRole: 'top_lift', noteSummary: 'Citrus · Mariene noten · Basilicum · Sandelhout' },
          ],
        },
      ],
    },
  },
  {
    id: 'wishlist-boutique-archive',
    name: 'Wishlist & European / Oriental Houses',
    subtitle: 'House of Thêom · Jawhara · Swiss Arabian · Chanel · Armani · Karl Lagerfeld',
    origin: 'Frankrijk · Italië · VAE · Nederland',
    founded: 'Geselecteerde Wishlist & Referentie-Architectuur',
    accentColor: '#e11d48',
    bottleIds: [
      'theom-royal-affair',
      'theom-heavens-reserve',
      'theom-midnight-cherry',
      'lattafa-khamrah',
      'kl-bois-de-vetiver',
      'jimmy-choo-man-aqua',
      'chanel-allure-homme-sport',
      'armani-code',
      'tommy-hilfiger-tommy',
      'van-gils-frosted',
      'jawhara-sweet-dates',
      'jawhara-golden-nectar',
      'swiss-arabian-shaghaf-oud',
    ],
    houseDna: {
      overview:
        'Een gecureerde wishlist die twee uitersten samenbrengt: diepe Arabisch-gourmand ankers (Thêom, Jawhara, Shaghaf Oud, Khamrah) en scherpe Europese hout/citrus lifts (Bois de Vétiver, Allure Homme Sport, Armani Code).',
      bottleArchitecture:
        'Robijn- en goudkarafkristal tegenover geborsteld aluminium (Chanel), mat-obsidiaan (Armani Code) en strak apothekersglas (Karl Lagerfeld).',
      oilPhilosophy:
        'Door Europees droog vetiver of mariene aldehyden te koppelen aan Arabische dadels/oud ontstaat maximale structurele spanning zonder stroperigheid.',
      craftPillars: [
        'Karl Lagerfeld Bois de Vétiver is de ideale budget-vriendelijke vetiver-lift naast zoete bases.',
        'House of Thêom & Jawhara verdiepen het cognac-, honing- en dadel-repertoire.',
        'Chanel Allure Homme Sport & Armani Code dienen als gepolijste allround benchmarks.',
      ],
    },
    lineageMap: {
      summary:
        'Overzicht van wishlist-kandidaten opgedeeld in Oosterse gourmands en frisse droge lifts.',
      lines: [
        {
          lineName: 'House of Thêom, Jawhara & Swiss Arabian',
          roleBadge: 'Wishlist · Base Anchors',
          olfactoryLineage:
            'Cognac-praliné (Heaven’s Reserve), saffraan-vanille (Royal Affair), honing-dadels (Jawhara) en saffraan-oud-praliné (Shaghaf Oud).',
          inspirationContext:
            'Maximale projectie en diepte; combineer spaarzaam (1 spray) met frisse lifts.',
          keyBottles: [
            { bottleId: 'theom-heavens-reserve', label: "House of Thêom Heaven's Reserve (Extrait)", layerRole: 'base_anchor', noteSummary: 'Cognac · Kaneel · Praliné · Eikenmos · Vanille' },
            { bottleId: 'theom-royal-affair', label: 'House of Thêom Royal Affair (EDP)', layerRole: 'base_anchor', noteSummary: 'Saffraan · Kardemom · Vanille · Roos · Amber' },
            { bottleId: 'jawhara-sweet-dates', label: 'Jawhara Sweet Dates (EDP)', layerRole: 'base_anchor', noteSummary: 'Dadels · Honing · Kaneel · Vanille · Amber' },
            { bottleId: 'swiss-arabian-shaghaf-oud', label: 'Swiss Arabian Shaghaf Oud (EDP)', layerRole: 'base_anchor', noteSummary: 'Saffraan · Oud · Roos · Praliné · Vanille' },
          ],
        },
        {
          lineName: 'European Crisp & Woody Lifts',
          roleBadge: 'Wishlist · Crisp Lifts',
          olfactoryLineage:
            'Bloedsinaasappel-vetiver (Bois de Vétiver), aldehyden-sinaasappel (Allure Homme Sport), iris-tonka (Armani Code) en frisse mariene EDT’s.',
          inspirationContext:
            'Nauwkeurig geselecteerd om zoete vanille- en koffie-bases open te snijden.',
          keyBottles: [
            { bottleId: 'kl-bois-de-vetiver', label: 'Karl Lagerfeld Bois de Vétiver (EDT)', layerRole: 'top_lift', noteSummary: 'Bloedsinaasappel · Roze grapefruit · Vetiver · Ambroxan' },
            { bottleId: 'chanel-allure-homme-sport', label: 'Chanel Allure Homme Sport (EDT)', layerRole: 'top_lift', noteSummary: 'Sinaasappel · Zeewater · Aldehyden · Tonkaboon · Muskus' },
            { bottleId: 'armani-code', label: 'Giorgio Armani Code (EDP)', layerRole: 'base_anchor', noteSummary: 'Bergamot · Iris · Salie · Tonkaboon · Cederhout' },
            { bottleId: 'jimmy-choo-man-aqua', label: 'Jimmy Choo Man Aqua (EDT)', layerRole: 'top_lift', noteSummary: 'Kardemom · Grapefruit · Zeewater · Salie · Patchouli' },
          ],
        },
      ],
    },
  },
];
