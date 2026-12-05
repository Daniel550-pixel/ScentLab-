import { CustomBottleShape, CustomCapFinish, Fragrance } from '../types/fragrance';

export type BottleArchetypeId =
  | 'dior_sauvage'
  | 'dior_homme'
  | 'jpg_torso'
  | 'armani_swy'
  | 'ch_badboy'
  | 'chanel_bleu'
  | 'chanel_allure'
  | 'ysl_y'
  | 'ysl_lanuit'
  | 'prada_lhomme'
  | 'prada_lunarossa'
  | 'gucci_guilty'
  | 'boss_bottled'
  | 'coach_pebble'
  | 'tomford_private'
  | 'tomford_ombre'
  | 'creed_aventus'
  | 'pdm_crest'
  | 'lv_apothecary'
  | 'mancera_cylinder'
  | 'nishane_cube'
  | 'initio_gem'
  | 'xerjoff_crown'
  | 'nasomatto_block'
  | 'ortoparisi_megamare'
  | 'byredo_bell'
  | 'crivelli_oud'
  | 'lattafa_khamrah'
  | 'lattafa_asad'
  | 'lattafa_kingdom'
  | 'lattafa_his_confession'
  | 'lattafa_fakhar'
  | 'afnan_supremacy'
  | 'afnan_9pm'
  | 'afnan_turathi'
  | 'armaf_cdnim'
  | 'rasasi_hawas'
  | 'rasasi_yuqawam'
  | 'larive_flacon'
  | 'larive_extreme'
  | 'larive_heroic'
  | 'fa_liquid_brun'
  | 'fa_royal_blend'
  | 'alhambra_azure'
  | 'fa_vulcan_feu'
  | 'arabiyat_marwa'
  | 'theom_cherry'
  | 'versace_eros'
  | 'mfk_br540'
  | 'atelier_prism';

export type LabelTheme =
  | 'silver_dark'
  | 'gold_dark'
  | 'cream_gold'
  | 'minimal_white'
  | 'minimal_obsidian'
  | 'crimson_gold'
  | 'cobalt_silver'
  | 'emerald_silver';

export interface BottleVisualSpec {
  archetype: BottleArchetypeId;
  modelLabel: string;
  bodyColor: string;
  glassTint: string;
  liquidColor: string;
  capColor: string;
  collarColor: string;
  accentColor: string;
  finish:
    | 'clear_glass'
    | 'smoked_glass'
    | 'matte_lacquer'
    | 'gloss_lacquer'
    | 'metallic'
    | 'leather_wrap';
  glassOpacity: number;
  capRoughness: number;
  capMetalness: number;
  labelTheme: LabelTheme;
  hasLeatherWrap?: boolean;
  hasSailorStripes?: boolean;
  hasRedAtomizer?: boolean;
  isTranslucentBody: boolean;
  customShape?: CustomBottleShape;
  customCapFinish?: CustomCapFinish;
}

export function resolveBottleSpec(bottle: Fragrance): BottleVisualSpec {
  const id = bottle.id.toLowerCase();
  const house = bottle.house.toLowerCase();
  const name = bottle.name.toLowerCase();
  const conc = bottle.concentration.toLowerCase();
  const liquid = bottle.customBottleConfig?.liquidTint || bottle.tint || '#D97706';

  if (bottle.customBottleConfig) {
    const cfg = bottle.customBottleConfig;
    const capMap: Record<
      CustomCapFinish,
      { color: string; collar: string; rough: number; metal: number }
    > = {
      matte_black: { color: '#111318', collar: '#CBD5E1', rough: 0.48, metal: 0.22 },
      brushed_gold: { color: '#D4AF37', collar: '#E5BD78', rough: 0.22, metal: 0.92 },
      chrome: { color: '#D8E0EA', collar: '#E2E8F0', rough: 0.14, metal: 0.96 },
      smoked_crystal: { color: '#242934', collar: '#94A3B8', rough: 0.08, metal: 0.12 },
    };
    const capSpec = capMap[cfg.capFinish] || capMap.matte_black;
    return {
      archetype: 'atelier_prism',
      modelLabel: `${bottle.house} · ${cfg.shape.replace('_', ' ')}`,
      bodyColor: cfg.glassTint,
      glassTint: cfg.glassTint,
      liquidColor: cfg.liquidTint,
      capColor: capSpec.color,
      collarColor: capSpec.collar,
      accentColor: cfg.liquidTint,
      finish: 'clear_glass',
      glassOpacity: 0.44,
      capRoughness: capSpec.rough,
      capMetalness: capSpec.metal,
      labelTheme: cfg.capFinish === 'brushed_gold' ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: true,
      customShape: cfg.shape,
      customCapFinish: cfg.capFinish,
    };
  }

  // 1. La Rive (Heroic Man, Extreme Story, Aqua)
  if (house.includes('la rive') || id.includes('larive') || name.includes('heroic') || name.includes('extreme story')) {
    const isHeroic = name.includes('heroic');
    const isAqua = name.includes('aqua');
    if (isAqua) {
      return {
        archetype: 'atelier_prism',
        modelLabel: 'La Rive Aqua · IJsblauw Matglas',
        bodyColor: '#E0F2FE',
        glassTint: '#38BDF8',
        liquidColor: '#0EA5E9',
        capColor: '#1E293B',
        collarColor: '#CBD5E1',
        accentColor: '#7DD3FC',
        finish: 'smoked_glass',
        glassOpacity: 0.48,
        capRoughness: 0.3,
        capMetalness: 0.45,
        labelTheme: 'minimal_white',
        isTranslucentBody: true,
        customShape: 'rectangular_apothecary',
      };
    }
    return {
      archetype: isHeroic ? 'larive_heroic' : 'larive_extreme',
      modelLabel: isHeroic
        ? 'La Rive Heroic Man · Sculpted Navy-Charcoal Flacon'
        : 'La Rive Extreme Story · Clear Glass & Smoked Liquid',
      bodyColor: isHeroic ? '#121B2D' : '#E2E8F0',
      glassTint: isHeroic ? '#1E293B' : '#CBD5E1',
      liquidColor: isHeroic ? '#334155' : '#1E293B',
      capColor: isHeroic ? '#111520' : '#0B0D12',
      collarColor: '#CBD5E1',
      accentColor: isHeroic ? '#94A3B8' : '#E2E8F0',
      finish: isHeroic ? 'matte_lacquer' : 'clear_glass',
      glassOpacity: isHeroic ? 0.88 : 0.36,
      capRoughness: 0.42,
      capMetalness: isHeroic ? 0.35 : 0.18,
      labelTheme: 'silver_dark',
      isTranslucentBody: !isHeroic,
    };
  }

  // 2. Dior Sauvage
  if (name.includes('sauvage')) {
    const isElixir = conc.includes('elixir');
    const isEdp = conc.includes('edp');
    return {
      archetype: 'dior_sauvage',
      modelLabel: isElixir ? 'Dior Sauvage · Elixir Flacon' : 'Dior Sauvage · Cilinder',
      bodyColor: isElixir ? '#091538' : isEdp ? '#0E2148' : '#1E3A5F',
      glassTint: isElixir ? '#0B1A42' : isEdp ? '#162C58' : '#335C85',
      liquidColor: isElixir ? '#1D4ED8' : liquid,
      capColor: '#0F131A',
      collarColor: '#CBD5E1',
      accentColor: isElixir ? '#93C5FD' : '#E2E8F0',
      finish: isElixir ? 'gloss_lacquer' : 'smoked_glass',
      glassOpacity: isElixir ? 0.92 : 0.72,
      capRoughness: 0.38,
      capMetalness: 0.25,
      labelTheme: isElixir ? 'cobalt_silver' : 'silver_dark',
      isTranslucentBody: !isElixir,
    };
  }

  // 3. Dior Homme / Dior Homme Sport
  if (name.includes('dior homme')) {
    const isSport = name.includes('sport');
    return {
      archetype: 'dior_homme',
      modelLabel: isSport ? 'Dior Homme Sport · Rode Atomizer' : 'Dior Homme Intense · Kristalblok',
      bodyColor: isSport ? '#F8FAFC' : '#2B2118',
      glassTint: isSport ? '#E2E8F0' : '#F5E6D3',
      liquidColor: isSport ? '#FDE68A' : '#B78B52',
      capColor: '#0D1017',
      collarColor: isSport ? '#DC2626' : '#D4AF37',
      accentColor: isSport ? '#DC2626' : '#E2E8F0',
      finish: 'clear_glass',
      glassOpacity: isSport ? 0.36 : 0.42,
      capRoughness: 0.22,
      capMetalness: 0.35,
      labelTheme: isSport ? 'minimal_white' : 'minimal_obsidian',
      hasRedAtomizer: isSport,
      isTranslucentBody: true,
    };
  }

  // 4. Jean Paul Gaultier Le Male / Ultra Male / Le Beau Paradise Garden
  if (house.includes('gaultier') || house === 'jpg' || name.includes('le male') || name.includes('ultra male') || name.includes('paradise garden')) {
    const isParadise = name.includes('paradise');
    if (isParadise) {
      return {
        archetype: 'jpg_torso',
        modelLabel: 'JPG Le Beau Paradise Garden · Smaragd Kristal Torso',
        bodyColor: '#059669',
        glassTint: '#10B981',
        liquidColor: '#047857',
        capColor: '#D4AF37',
        collarColor: '#D4AF37',
        accentColor: '#34D399',
        finish: 'clear_glass',
        glassOpacity: 0.54,
        capRoughness: 0.18,
        capMetalness: 0.9,
        labelTheme: 'emerald_silver',
        hasSailorStripes: false,
        isTranslucentBody: true,
      };
    }
    const isElixir = conc.includes('elixir');
    const isParfum = name.includes('le parfum');
    const isUltra = name.includes('ultra');
    return {
      archetype: 'jpg_torso',
      modelLabel: isElixir
        ? 'JPG Le Male · Goud-Rib Torso'
        : isParfum
        ? 'JPG Le Male · Mat-Zwart Torso'
        : isUltra
        ? 'JPG Ultra Male · Diepblauw Strepen'
        : 'JPG Le Male · Sculpted Torso',
      bodyColor: isElixir ? '#C8922A' : isParfum ? '#141720' : isUltra ? '#171C36' : '#1E6F78',
      glassTint: isElixir ? '#F59E0B' : isParfum ? '#1E2430' : isUltra ? '#312E81' : '#2DD4BF',
      liquidColor: liquid,
      capColor: '#D4D9E2',
      collarColor: isElixir || isParfum ? '#D4AF37' : '#E2E8F0',
      accentColor: isElixir || isParfum ? '#F59E0B' : '#94A3B8',
      finish: isElixir ? 'metallic' : isParfum ? 'matte_lacquer' : 'smoked_glass',
      glassOpacity: isElixir ? 0.96 : isParfum ? 0.94 : 0.78,
      capRoughness: 0.16,
      capMetalness: 0.92,
      labelTheme: isElixir || isParfum ? 'gold_dark' : 'silver_dark',
      hasSailorStripes: !isParfum,
      isTranslucentBody: !isElixir && !isParfum,
    };
  }

  // 5. Emporio Armani Stronger With You
  if (house.includes('armani') || name.includes('stronger with you')) {
    const isOud = name.includes('oud');
    const isIntensely = name.includes('intensely');
    return {
      archetype: 'armani_swy',
      modelLabel: isOud
        ? 'Armani SWY Oud · Zwart-Goud Flacon'
        : 'Armani SWY · Dubbele-Ring Flacon',
      bodyColor: isOud ? '#18121E' : '#7C3A16',
      glassTint: isOud ? '#3B0764' : isIntensely ? '#C2410C' : '#F59E0B',
      liquidColor: isOud ? '#581C87' : isIntensely ? '#B45309' : '#D97706',
      capColor: isOud ? '#C59B43' : '#292E39',
      collarColor: isOud ? '#D4AF37' : '#CBD5E1',
      accentColor: isOud ? '#F59E0B' : '#E2E8F0',
      finish: isOud ? 'gloss_lacquer' : 'clear_glass',
      glassOpacity: isOud ? 0.92 : 0.45,
      capRoughness: 0.25,
      capMetalness: 0.85,
      labelTheme: isOud ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: !isOud,
    };
  }

  // 6. Carolina Herrera Bad Boy
  if (house.includes('carolina herrera') || name.includes('bad boy')) {
    const isCobalt = name.includes('cobalt');
    return {
      archetype: 'ch_badboy',
      modelLabel: isCobalt ? 'Bad Boy · Kobalt Bliksemschicht' : 'Bad Boy · Obsidiaan Bliksem',
      bodyColor: isCobalt ? '#1E40AF' : '#0B0D14',
      glassTint: isCobalt ? '#2563EB' : '#1E293B',
      liquidColor: isCobalt ? '#3B82F6' : liquid,
      capColor: isCobalt ? '#1D4ED8' : '#111520',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'gloss_lacquer',
      glassOpacity: 0.95,
      capRoughness: 0.18,
      capMetalness: 0.8,
      labelTheme: isCobalt ? 'cobalt_silver' : 'gold_dark',
      isTranslucentBody: false,
    };
  }

  // 7. Chanel Allure Homme Sport & Bleu de Chanel
  if (house.includes('chanel') || name.includes('bleu de chanel') || name.includes('allure')) {
    const isAllure = name.includes('allure');
    if (isAllure) {
      return {
        archetype: 'chanel_allure',
        modelLabel: 'Chanel Allure Homme Sport · Geborsteld Metaal',
        bodyColor: '#94A3B8',
        glassTint: '#CBD5E1',
        liquidColor: '#E2E8F0',
        capColor: '#1E222B',
        collarColor: '#DC2626',
        accentColor: '#F8FAFC',
        finish: 'metallic',
        glassOpacity: 0.95,
        capRoughness: 0.26,
        capMetalness: 0.55,
        labelTheme: 'minimal_white',
        isTranslucentBody: false,
      };
    }
    return {
      archetype: 'chanel_bleu',
      modelLabel: 'Chanel Bleu · Monoliet Kristal',
      bodyColor: '#0B162C',
      glassTint: '#102142',
      liquidColor: liquid,
      capColor: '#0A0D14',
      collarColor: '#CBD5E1',
      accentColor: '#D4AF37',
      finish: 'smoked_glass',
      glassOpacity: 0.72,
      capRoughness: 0.24,
      capMetalness: 0.55,
      labelTheme: name.includes('parfum') ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: true,
    };
  }

  // 8. Yves Saint Laurent La Nuit de L'Homme
  if (name.includes('la nuit')) {
    return {
      archetype: 'ysl_lanuit',
      modelLabel: "YSL La Nuit · Zeskantige Dop",
      bodyColor: '#1E1B24',
      glassTint: '#3B2F4A',
      liquidColor: '#C2410C',
      capColor: '#0E1016',
      collarColor: '#1E293B',
      accentColor: '#E2E8F0',
      finish: 'smoked_glass',
      glassOpacity: 0.62,
      capRoughness: 0.55,
      capMetalness: 0.15,
      labelTheme: 'silver_dark',
      isTranslucentBody: true,
    };
  }

  // 9. Yves Saint Laurent Y / MYSLF
  if (house.includes('yves saint laurent') || house === 'ysl' || name.includes('myslf') || /\by\b/i.test(name)) {
    const isMyslf = name.includes('myslf');
    return {
      archetype: 'ysl_y',
      modelLabel: isMyslf ? 'YSL MYSLF · Zwarte Monoliet' : 'YSL Y · Zilveren Y-Flacon',
      bodyColor: isMyslf ? '#080A0F' : '#112238',
      glassTint: isMyslf ? '#0B0E14' : '#38BDF8',
      liquidColor: isMyslf ? '#334155' : '#0EA5E9',
      capColor: '#0D1017',
      collarColor: '#E2E8F0',
      accentColor: '#CBD5E1',
      finish: isMyslf ? 'gloss_lacquer' : 'smoked_glass',
      glassOpacity: isMyslf ? 0.96 : 0.58,
      capRoughness: 0.28,
      capMetalness: 0.35,
      labelTheme: 'silver_dark',
      isTranslucentBody: !isMyslf,
    };
  }

  // 10. Prada Luna Rossa Carbon / Ocean vs Prada L'Homme
  if (name.includes('luna rossa') || name.includes('carbon') || name.includes('ocean')) {
    const isOcean = name.includes('ocean');
    return {
      archetype: 'prada_lunarossa',
      modelLabel: isOcean ? 'Prada Luna Rossa Ocean · Diepblauw & Rode Streep' : 'Prada Luna Rossa Carbon · Antraciet Schild',
      bodyColor: isOcean ? '#0C2D5A' : '#1E2229',
      glassTint: isOcean ? '#0284C7' : '#334155',
      liquidColor: isOcean ? '#0EA5E9' : '#64748B',
      capColor: '#12151C',
      collarColor: '#DC2626',
      accentColor: '#DC2626',
      finish: isOcean ? 'smoked_glass' : 'matte_lacquer',
      glassOpacity: isOcean ? 0.65 : 0.88,
      capRoughness: 0.24,
      capMetalness: 0.6,
      labelTheme: isOcean ? 'cobalt_silver' : 'minimal_obsidian',
      isTranslucentBody: isOcean,
    };
  }

  if (house.includes('prada') || name.includes("l'homme")) {
    const isIntense = name.includes('intense');
    return {
      archetype: 'prada_lhomme',
      modelLabel: isIntense ? "Prada L'Homme Intense · Saffiano Leer" : "Prada L'Homme · D-Vorm Flacon",
      bodyColor: isIntense ? '#11131A' : '#CBD5E1',
      glassTint: '#94A3B8',
      liquidColor: liquid,
      capColor: isIntense ? '#0F131A' : '#CBD5E1',
      collarColor: '#E2E8F0',
      accentColor: '#E2E8F0',
      finish: isIntense ? 'leather_wrap' : 'metallic',
      glassOpacity: 0.65,
      capRoughness: 0.25,
      capMetalness: 0.8,
      labelTheme: isIntense ? 'silver_dark' : 'minimal_obsidian',
      hasLeatherWrap: isIntense,
      isTranslucentBody: true,
    };
  }

  // 11. Gucci Guilty
  if (house.includes('gucci') || name.includes('guilty')) {
    return {
      archetype: 'gucci_guilty',
      modelLabel: 'Gucci Guilty · Gunmetal Schild',
      bodyColor: '#2E3440',
      glassTint: '#64748B',
      liquidColor: '#94A3B8',
      capColor: '#3B4252',
      collarColor: '#D8DEE9',
      accentColor: '#D4AF37',
      finish: 'metallic',
      glassOpacity: 0.55,
      capRoughness: 0.22,
      capMetalness: 0.9,
      labelTheme: 'silver_dark',
      isTranslucentBody: true,
    };
  }

  // 12. Coach Green & Hugo Boss
  if (name.includes('coach') && !name.includes('boss')) {
    return {
      archetype: 'coach_pebble',
      modelLabel: 'Coach Green · Smaragd Kiezel',
      bodyColor: '#166534',
      glassTint: '#22C55E',
      liquidColor: '#22C55E',
      capColor: '#334155',
      collarColor: '#94A3B8',
      accentColor: '#14532D',
      finish: 'smoked_glass',
      glassOpacity: 0.56,
      capRoughness: 0.24,
      capMetalness: 0.88,
      labelTheme: 'emerald_silver',
      isTranslucentBody: true,
    };
  }

  if (house.includes('hugo boss') || name.includes('boss')) {
    const isLimited = name.includes('limited');
    return {
      archetype: 'boss_bottled',
      modelLabel: isLimited
        ? 'Boss Bottled Limited · Brushed Gunmetal-Silver Flask'
        : 'Boss Bottled · Klassiek Kristal',
      bodyColor: isLimited ? '#334155' : '#2A2218',
      glassTint: isLimited ? '#475569' : '#E2E8F0',
      liquidColor: isLimited ? '#94A3B8' : '#F59E0B',
      capColor: isLimited ? '#64748B' : '#94A3B8',
      collarColor: '#E2E8F0',
      accentColor: isLimited ? '#CBD5E1' : '#F59E0B',
      finish: isLimited ? 'metallic' : 'clear_glass',
      glassOpacity: isLimited ? 0.94 : 0.36,
      capRoughness: 0.24,
      capMetalness: 0.9,
      labelTheme: 'silver_dark',
      isTranslucentBody: !isLimited,
    };
  }

  // 13. Tom Ford Ombré Leather (Cylindrical matte leather flacon)
  if (name.includes('ombré leather') || name.includes('ombre leather')) {
    const isParfum = conc.includes('parfum');
    return {
      archetype: 'tomford_ombre',
      modelLabel: 'Tom Ford · Mat-Leer Cilinder',
      bodyColor: '#121318',
      glassTint: '#18181B',
      liquidColor: '#78350F',
      capColor: '#121318',
      collarColor: isParfum ? '#E2E8F0' : '#3F3F46',
      accentColor: isParfum ? '#F8FAFC' : '#D4AF37',
      finish: 'matte_lacquer',
      glassOpacity: 0.98,
      capRoughness: 0.65,
      capMetalness: 0.08,
      labelTheme: isParfum ? 'minimal_white' : 'minimal_obsidian',
      hasLeatherWrap: true,
      isTranslucentBody: false,
    };
  }

  // 14. Tom Ford Private Blend (Oud Wood, Tobacco Vanille, Lost Cherry)
  if (house.includes('tom ford')) {
    const isCherry = name.includes('cherry');
    const isOudWood = name.includes('oud wood');
    return {
      archetype: 'tomford_private',
      modelLabel: isCherry
        ? 'Tom Ford · Robijn Private Blend'
        : isOudWood
        ? 'Tom Ford Oud Wood · Rookglas Private Blend'
        : 'Tom Ford · Schaakstuk Apothecary',
      bodyColor: isCherry ? '#7F1D1D' : isOudWood ? '#1E1D22' : '#261710',
      glassTint: isCherry ? '#DC2626' : isOudWood ? '#373540' : '#432515',
      liquidColor: isCherry ? '#E11D48' : isOudWood ? '#6B7280' : '#92400E',
      capColor: isCherry ? '#69121B' : isOudWood ? '#1C1B20' : '#1B1410',
      collarColor: isOudWood ? '#CBD5E1' : '#D4AF37',
      accentColor: isOudWood ? '#CBD5E1' : '#D4AF37',
      finish: 'smoked_glass',
      glassOpacity: 0.78,
      capRoughness: 0.22,
      capMetalness: 0.4,
      labelTheme: isCherry ? 'crimson_gold' : isOudWood ? 'silver_dark' : 'gold_dark',
      isTranslucentBody: true,
    };
  }

  // 15. Creed Aventus & Green Irish Tweed
  if (house.includes('creed') || name.includes('aventus') || name.includes('green irish tweed')) {
    const isGit = name.includes('green irish tweed');
    return {
      archetype: 'creed_aventus',
      modelLabel: isGit ? 'Creed Green Irish Tweed · Mat-Zwart Heupfles' : 'Creed Aventus · Leren Heupfles',
      bodyColor: '#14171F',
      glassTint: isGit ? '#111319' : '#E2E8F0',
      liquidColor: '#EAB308',
      capColor: '#11151E',
      collarColor: isGit ? '#D4AF37' : '#E2E8F0',
      accentColor: '#D4AF37',
      finish: isGit ? 'matte_lacquer' : 'clear_glass',
      glassOpacity: isGit ? 0.96 : 0.36,
      capRoughness: 0.25,
      capMetalness: 0.75,
      labelTheme: isGit ? 'gold_dark' : 'cream_gold',
      hasLeatherWrap: !isGit,
      isTranslucentBody: !isGit,
    };
  }

  // 16. Afnan Supremacy (Collector's Edition, Not Only Intense, Silver)
  if (house.includes('afnan') && name.includes('supremacy')) {
    const isNoI = name.includes('not only intense');
    const isCE = name.includes('collector');
    return {
      archetype: 'afnan_supremacy',
      modelLabel: isNoI
        ? 'Afnan Supremacy NOI · Antraciet Medaillon'
        : isCE
        ? "Afnan Supremacy Collector's · Zilver-Goud Schild"
        : 'Afnan Supremacy Silver · Chroom Medaillon',
      bodyColor: isNoI ? '#1E2430' : isCE ? '#272934' : '#64748B',
      glassTint: isNoI ? '#334155' : isCE ? '#475569' : '#94A3B8',
      liquidColor: liquid,
      capColor: isCE ? '#D4AF37' : '#CBD5E1',
      collarColor: '#E2E8F0',
      accentColor: '#D4AF37',
      finish: 'metallic',
      glassOpacity: 0.92,
      capRoughness: 0.18,
      capMetalness: 0.94,
      labelTheme: isCE ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: false,
    };
  }

  // 17. Parfums de Marly (Layton, Herod, Althaïr, Haltane, Percival, Pegasus)
  if (house.includes('marly')) {
    const isAlthair = name.includes('altha');
    const isHaltane = name.includes('haltane');
    const isHerod = name.includes('herod');
    const isPercival = name.includes('percival');
    const isPegasus = name.includes('pegasus');
    return {
      archetype: 'pdm_crest',
      modelLabel: isAlthair
        ? 'Parfums de Marly Althaïr · Brons-Goud Wapen'
        : isHaltane
        ? 'Parfums de Marly Haltane · Smaragd & Goud'
        : isHerod
        ? 'Parfums de Marly Herod · Antraciet Wapen'
        : isPercival
        ? 'Parfums de Marly Percival · Azuur Kristal'
        : isPegasus
        ? 'Parfums de Marly Pegasus · Spiegelchroom'
        : 'Parfums de Marly Layton · Koningsblauw Wapen',
      bodyColor: isAlthair
        ? '#B7791F'
        : isHaltane
        ? '#14422D'
        : isHerod
        ? '#262932'
        : isPercival
        ? '#1D4ED8'
        : isPegasus
        ? '#CBD5E1'
        : '#15223B',
      glassTint: isAlthair ? '#D97706' : isHaltane ? '#15803D' : isPercival ? '#2563EB' : '#334155',
      liquidColor: liquid,
      capColor: isAlthair || isHaltane ? '#D4AF37' : '#CBD5E1',
      collarColor: isAlthair || isHaltane ? '#D4AF37' : '#E2E8F0',
      accentColor: isAlthair || isHaltane ? '#F59E0B' : '#E2E8F0',
      finish: isAlthair || isPegasus ? 'metallic' : isPercival ? 'smoked_glass' : 'matte_lacquer',
      glassOpacity: isPercival ? 0.65 : 0.96,
      capRoughness: 0.16,
      capMetalness: 0.94,
      labelTheme: isAlthair || isHaltane ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: isPercival,
    };
  }

  // 18. Louis Vuitton (Imagination, Ombre Nomade)
  if (house.includes('louis vuitton') || id.startsWith('lv-')) {
    const isNomade = name.includes('nomade');
    return {
      archetype: 'lv_apothecary',
      modelLabel: isNomade ? 'Louis Vuitton · Ombre Apothecary' : 'Louis Vuitton · Azuur Apothecary',
      bodyColor: isNomade ? '#1A1118' : '#E0F2FE',
      glassTint: isNomade ? '#2D1A2B' : '#7DD3FC',
      liquidColor: isNomade ? '#581C87' : '#38BDF8',
      capColor: '#0C0F16',
      collarColor: isNomade ? '#D4AF37' : '#CBD5E1',
      accentColor: '#D4AF37',
      finish: isNomade ? 'smoked_glass' : 'clear_glass',
      glassOpacity: isNomade ? 0.84 : 0.34,
      capRoughness: 0.3,
      capMetalness: 0.35,
      labelTheme: isNomade ? 'gold_dark' : 'minimal_white',
      isTranslucentBody: true,
    };
  }

  // 19. Mancera (Cedrat Boise, Red Tobacco)
  if (house.includes('mancera')) {
    const isRed = name.includes('red tobacco');
    return {
      archetype: 'mancera_cylinder',
      modelLabel: isRed ? 'Mancera · Robijn Apothecary' : 'Mancera · Goudrand Cilinder',
      bodyColor: isRed ? '#7F1D1D' : '#F8FAFC',
      glassTint: isRed ? '#B91C1C' : '#FEF3C7',
      liquidColor: isRed ? '#DC2626' : '#FACC15',
      capColor: '#12151C',
      collarColor: '#D4AF37',
      accentColor: '#D4AF37',
      finish: isRed ? 'smoked_glass' : 'clear_glass',
      glassOpacity: isRed ? 0.65 : 0.34,
      capRoughness: 0.25,
      capMetalness: 0.78,
      labelTheme: 'cream_gold',
      isTranslucentBody: true,
    };
  }

  // 20. Nishane (Hacivat, Ani)
  if (house.includes('nishane')) {
    const isAni = name.includes('ani');
    return {
      archetype: 'nishane_cube',
      modelLabel: isAni ? 'Nishane Ani · Donkere Kroon-Kubus' : 'Nishane Hacivat · Kroon-Kubus',
      bodyColor: isAni ? '#1C1612' : '#F8FAFC',
      glassTint: isAni ? '#3B2818' : '#E2E8F0',
      liquidColor: isAni ? '#F59E0B' : '#FACC15',
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: isAni ? 'smoked_glass' : 'clear_glass',
      glassOpacity: isAni ? 0.72 : 0.35,
      capRoughness: 0.18,
      capMetalness: 0.94,
      labelTheme: 'cream_gold',
      isTranslucentBody: true,
    };
  }

  // 21. Initio Parfums Privés
  if (house.includes('initio')) {
    const isSideEffect = name.includes('side effect');
    return {
      archetype: 'initio_gem',
      modelLabel: isSideEffect ? 'Initio Side Effect · Bordeaux Diamant' : 'Initio Oud for Greatness · Goud-Zwart',
      bodyColor: isSideEffect ? '#4C0D1E' : '#11131A',
      glassTint: isSideEffect ? '#881337' : '#1E293B',
      liquidColor: liquid,
      capColor: isSideEffect ? '#4C0D1E' : '#11131A',
      collarColor: '#D4AF37',
      accentColor: '#D4AF37',
      finish: 'matte_lacquer',
      glassOpacity: 0.97,
      capRoughness: 0.4,
      capMetalness: 0.3,
      labelTheme: isSideEffect ? 'crimson_gold' : 'gold_dark',
      isTranslucentBody: false,
    };
  }

  // 22. Xerjoff (Naxos, Erba Pura)
  if (house.includes('xerjoff')) {
    const isErba = name.includes('erba');
    return {
      archetype: 'xerjoff_crown',
      modelLabel: isErba ? 'Xerjoff Erba Pura · Turkoois Fluweel' : 'Xerjoff Naxos · Gouden Kroon Flacon',
      bodyColor: isErba ? '#0891B2' : '#9A6B22',
      glassTint: isErba ? '#06B6D4' : '#F59E0B',
      liquidColor: liquid,
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: isErba ? 'matte_lacquer' : 'smoked_glass',
      glassOpacity: isErba ? 0.96 : 0.56,
      capRoughness: 0.16,
      capMetalness: 0.95,
      labelTheme: 'gold_dark',
      isTranslucentBody: !isErba,
    };
  }

  // 23. Orto Parisi Megamare (cylindrical bottle + oxidized sea-salt metal cap)
  if (house.includes('orto parisi') || name.includes('megamare')) {
    return {
      archetype: 'ortoparisi_megamare',
      modelLabel: 'Orto Parisi Megamare · Geoxideerde Zoutdop',
      bodyColor: '#0F766E',
      glassTint: '#5EEAD4',
      liquidColor: '#0D9488',
      capColor: '#5B6770',
      collarColor: '#94A3B8',
      accentColor: '#99F6E4',
      finish: 'clear_glass',
      glassOpacity: 0.42,
      capRoughness: 0.78,
      capMetalness: 0.6,
      labelTheme: 'minimal_white',
      isTranslucentBody: true,
    };
  }

  // 24. Nasomatto Black Afgano (square glass block + towering charred-wood cap)
  if (house.includes('nasomatto') || name.includes('afgano')) {
    return {
      archetype: 'nasomatto_block',
      modelLabel: 'Nasomatto Black Afgano · Monumentale Houtdop',
      bodyColor: '#1C1917',
      glassTint: '#44403C',
      liquidColor: '#1C1612',
      capColor: '#1E1610',
      collarColor: '#94A3B8',
      accentColor: '#78350F',
      finish: 'clear_glass',
      glassOpacity: 0.44,
      capRoughness: 0.85,
      capMetalness: 0.05,
      labelTheme: 'minimal_white',
      isTranslucentBody: true,
    };
  }

  // 25. Maison Crivelli Oud Maracujá vs Byredo Bal d'Afrique
  if (name.includes('maracuj') || house.includes('crivelli')) {
    return {
      archetype: 'crivelli_oud',
      modelLabel: 'Maison Crivelli · Gehamerd Amber & Leer',
      bodyColor: '#9A3412',
      glassTint: '#EA580C',
      liquidColor: '#C2410C',
      capColor: '#171412',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'smoked_glass',
      glassOpacity: 0.56,
      capRoughness: 0.55,
      capMetalness: 0.22,
      labelTheme: 'cream_gold',
      isTranslucentBody: true,
    };
  }

  if (house.includes('byredo') || name.includes('afrique')) {
    return {
      archetype: 'byredo_bell',
      modelLabel: "Byredo Bal d'Afrique · Minimalistische Bel-Flacon",
      bodyColor: '#F8FAFC',
      glassTint: '#F1F5F9',
      liquidColor: '#EAB308',
      capColor: '#0A0D14',
      collarColor: '#E2E8F0',
      accentColor: '#0F172A',
      finish: 'clear_glass',
      glassOpacity: 0.34,
      capRoughness: 0.18,
      capMetalness: 0.25,
      labelTheme: 'minimal_white',
      isTranslucentBody: true,
    };
  }

  // 26. Lattafa Khamrah / Khamrah Qahwa
  if (name.includes('khamrah')) {
    const isQahwa = name.includes('qahwa');
    return {
      archetype: 'lattafa_khamrah',
      modelLabel: isQahwa ? 'Lattafa Khamrah Qahwa · Espresso Kristalkaraf' : 'Lattafa Khamrah · Facet Kristalkaraf',
      bodyColor: isQahwa ? '#451A03' : '#78350F',
      glassTint: isQahwa ? '#B45309' : '#F59E0B',
      liquidColor: isQahwa ? '#5C260A' : '#B45309',
      capColor: '#12141B',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'clear_glass',
      glassOpacity: 0.44,
      capRoughness: 0.22,
      capMetalness: 0.5,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
    };
  }

  // 27. Lattafa The Kingdom (gold shield bust + crown collar)
  if (name.includes('kingdom')) {
    return {
      archetype: 'lattafa_kingdom',
      modelLabel: 'Lattafa The Kingdom · Gouden Kroonschild',
      bodyColor: '#C59B43',
      glassTint: '#F59E0B',
      liquidColor: liquid,
      capColor: '#D4AF37',
      collarColor: '#FDE68A',
      accentColor: '#F59E0B',
      finish: 'metallic',
      glassOpacity: 0.96,
      capRoughness: 0.18,
      capMetalness: 0.92,
      labelTheme: 'cream_gold',
      isTranslucentBody: false,
    };
  }

  // 28. Lattafa HIS CONFESSION (sculpted white alabaster hooded bust)
  if (name.includes('confession')) {
    return {
      archetype: 'lattafa_his_confession',
      modelLabel: 'Lattafa HIS CONFESSION · Albast Sculptuur',
      bodyColor: '#E7E2D8',
      glassTint: '#F5F5F4',
      liquidColor: '#B78B52',
      capColor: '#EAE4D7',
      collarColor: '#D4AF37',
      accentColor: '#D4AF37',
      finish: 'matte_lacquer',
      glassOpacity: 0.98,
      capRoughness: 0.45,
      capMetalness: 0.12,
      labelTheme: 'cream_gold',
      isTranslucentBody: false,
    };
  }

  // 29. Lattafa Fakhar / Nebras
  if (name.includes('fakhar') || name.includes('nebras')) {
    const isNebras = name.includes('nebras');
    return {
      archetype: 'lattafa_fakhar',
      modelLabel: isNebras ? 'Lattafa Nebras · Zwart & Gouden Kubus' : 'Lattafa Fakhar · Zilver-Lattice Flacon',
      bodyColor: isNebras ? '#0E1016' : '#111622',
      glassTint: '#334155',
      liquidColor: liquid,
      capColor: isNebras ? '#D4AF37' : '#CBD5E1',
      collarColor: isNebras ? '#D4AF37' : '#E2E8F0',
      accentColor: isNebras ? '#F59E0B' : '#CBD5E1',
      finish: isNebras ? 'matte_lacquer' : 'metallic',
      glassOpacity: 0.95,
      capRoughness: 0.22,
      capMetalness: 0.9,
      labelTheme: isNebras ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: false,
    };
  }

  // 30. Lattafa Asad / Opulent Oud / Teriaq
  if (house.includes('lattafa') || name.includes('asad') || name.includes('opulent oud')) {
    return {
      archetype: 'lattafa_asad',
      modelLabel: 'Lattafa Asad · Fluted Goud-Zwart',
      bodyColor: '#0E1016',
      glassTint: '#334155',
      liquidColor: liquid,
      capColor: '#161922',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'matte_lacquer',
      glassOpacity: 0.96,
      capRoughness: 0.2,
      capMetalness: 0.9,
      labelTheme: 'gold_dark',
      isTranslucentBody: false,
    };
  }

  // 31. Armaf Club de Nuit (obsidian octagonal block + neck chain + hanging crest)
  if (house.includes('armaf') || name.includes('club de nuit') || name.includes('cdn')) {
    const isUrban = name.includes('urban');
    return {
      archetype: 'armaf_cdnim',
      modelLabel: isUrban ? 'Armaf CDN Urban Man Elixir · Zwart-Zilver' : 'Armaf CDNIM · Obsidian & Zilverketting',
      bodyColor: '#0E1118',
      glassTint: '#1E293B',
      liquidColor: liquid,
      capColor: '#171B26',
      collarColor: '#E2E8F0',
      accentColor: '#CBD5E1',
      finish: 'gloss_lacquer',
      glassOpacity: 0.9,
      capRoughness: 0.18,
      capMetalness: 0.85,
      labelTheme: 'silver_dark',
      isTranslucentBody: false,
    };
  }

  // 32. Afnan Turathi Blue / Electric (curved Art-Deco fluted arch)
  if (name.includes('turathi')) {
    const isElectric = name.includes('electric');
    return {
      archetype: 'afnan_turathi',
      modelLabel: isElectric ? 'Afnan Turathi Electric · Azuur Boog' : 'Afnan Turathi Blue · Kobalt Juweel',
      bodyColor: isElectric ? '#0EA5E9' : '#0369A1',
      glassTint: isElectric ? '#38BDF8' : '#0284C7',
      liquidColor: isElectric ? '#38BDF8' : '#0EA5E9',
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#FDE68A',
      finish: 'smoked_glass',
      glassOpacity: 0.62,
      capRoughness: 0.18,
      capMetalness: 0.92,
      labelTheme: 'cobalt_silver',
      isTranslucentBody: true,
    };
  }

  // 33. Afnan 9PM / 9PM Rebel / 9 PM Elixir
  if (house.includes('afnan') || name.includes('9pm') || name.includes('9 pm')) {
    const isRebel = name.includes('rebel');
    const isElixir = conc.includes('elixir');
    return {
      archetype: 'afnan_9pm',
      modelLabel: isRebel
        ? 'Afnan 9PM Rebel · Karmijn & Zwart'
        : isElixir
        ? 'Afnan 9 PM Elixir · Smoked Goud-Obsidiaan'
        : 'Afnan 9PM · Zilver & Zwart Kristal',
      bodyColor: isRebel ? '#7F1D1D' : isElixir ? '#181424' : '#141720',
      glassTint: isRebel ? '#DC2626' : isElixir ? '#4C1D95' : '#334155',
      liquidColor: isRebel ? '#EA580C' : isElixir ? '#7C3AED' : liquid,
      capColor: isElixir ? '#D4AF37' : '#CBD5E1',
      collarColor: isElixir ? '#D4AF37' : '#E2E8F0',
      accentColor: isRebel ? '#EF4444' : isElixir ? '#F59E0B' : '#CBD5E1',
      finish: isRebel || isElixir ? 'gloss_lacquer' : 'smoked_glass',
      glassOpacity: isRebel || isElixir ? 0.92 : 0.66,
      capRoughness: 0.18,
      capMetalness: 0.9,
      labelTheme: isRebel ? 'crimson_gold' : isElixir ? 'gold_dark' : 'silver_dark',
      isTranslucentBody: !isRebel && !isElixir,
    };
  }

  // 34. Rasasi La Yuqawam (dark wood-leather monolith + brass inlay) vs Rasasi Hawas (ice glass + snake coil cap)
  if (name.includes('yuqawam')) {
    return {
      archetype: 'rasasi_yuqawam',
      modelLabel: 'Rasasi La Yuqawam · Donker Leer & Messing',
      bodyColor: '#2E1A12',
      glassTint: '#5C2C16',
      liquidColor: '#78350F',
      capColor: '#3F281C',
      collarColor: '#D4AF37',
      accentColor: '#D4AF37',
      finish: 'leather_wrap',
      glassOpacity: 0.94,
      capRoughness: 0.45,
      capMetalness: 0.25,
      labelTheme: 'gold_dark',
      hasLeatherWrap: true,
      isTranslucentBody: false,
    };
  }

  if (house.includes('rasasi') || name.includes('hawas')) {
    return {
      archetype: 'rasasi_hawas',
      modelLabel: 'Rasasi Hawas · IJs-Kristal & Python-Dop',
      bodyColor: '#38BDF8',
      glassTint: '#7DD3FC',
      liquidColor: '#0EA5E9',
      capColor: '#64748B',
      collarColor: '#CBD5E1',
      accentColor: '#38BDF8',
      finish: 'clear_glass',
      glassOpacity: 0.45,
      capRoughness: 0.35,
      capMetalness: 0.85,
      labelTheme: 'cobalt_silver',
      isTranslucentBody: true,
    };
  }

  // 35. Versace Eros (matrix partner)
  if (house.includes('versace') || name.includes('eros')) {
    return {
      archetype: 'versace_eros',
      modelLabel: 'Versace Eros · Turkoois Medusa Kristal',
      bodyColor: '#0891B2',
      glassTint: '#06B6D4',
      liquidColor: '#22D3EE',
      capColor: '#0E2448',
      collarColor: '#D4AF37',
      accentColor: '#D4AF37',
      finish: 'smoked_glass',
      glassOpacity: 0.62,
      capRoughness: 0.2,
      capMetalness: 0.78,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
    };
  }

  // 36. Maison Francis Kurkdjian Baccarat Rouge 540 (matrix partner)
  if (house.includes('mfk') || name.includes('br540') || name.includes('baccarat')) {
    return {
      archetype: 'mfk_br540',
      modelLabel: 'MFK Baccarat Rouge 540 · Robijn Extrait',
      bodyColor: '#991B1B',
      glassTint: '#DC2626',
      liquidColor: '#B91C1C',
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#FDE68A',
      finish: 'smoked_glass',
      glassOpacity: 0.72,
      capRoughness: 0.16,
      capMetalness: 0.94,
      labelTheme: 'crimson_gold',
      isTranslucentBody: true,
    };
  }

  // 37. Middle Eastern Base-Heavy & Top-Lift Editions (French Avenue, Maison Alhambra, Arabiyat, Lattafa Bourbon)
  if (name.includes('liquid brun')) {
    return {
      archetype: 'fa_liquid_brun',
      modelLabel: 'French Avenue Liquid Brun · Cognac-Amber Apothecary',
      bodyColor: '#5C2B12',
      glassTint: '#B45309',
      liquidColor: '#92400E',
      capColor: '#5C3A21',
      collarColor: '#B87333',
      accentColor: '#CD7F32',
      finish: 'smoked_glass',
      glassOpacity: 0.58,
      capRoughness: 0.42,
      capMetalness: 0.48,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
    };
  }

  if (name.includes('royal blend') || name.includes('séquoia') || name.includes('sequoia')) {
    return {
      archetype: 'fa_royal_blend',
      modelLabel: 'French Avenue Royal Blend Séquoia · Faceted Cognac Carafe',
      bodyColor: '#5B1112',
      glassTint: '#881337',
      liquidColor: '#7F1D1D',
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'clear_glass',
      glassOpacity: 0.44,
      capRoughness: 0.14,
      capMetalness: 0.85,
      labelTheme: 'crimson_gold',
      isTranslucentBody: true,
    };
  }

  if (name.includes('asad bourbon')) {
    return {
      archetype: 'lattafa_asad',
      modelLabel: 'Lattafa Asad Bourbon · Smoked-Obsidian & Amber Glass',
      bodyColor: '#1E1410',
      glassTint: '#4A2410',
      liquidColor: '#B45309',
      capColor: '#111014',
      collarColor: '#CD7F32',
      accentColor: '#D4AF37',
      finish: 'smoked_glass',
      glassOpacity: 0.56,
      capRoughness: 0.24,
      capMetalness: 0.86,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
    };
  }

  if (name.includes('jean lowe') || name.includes('azure')) {
    return {
      archetype: 'alhambra_azure',
      modelLabel: 'Maison Alhambra Jean Lowe Azure · Cobalt-Blue Apothecary',
      bodyColor: '#0369A1',
      glassTint: '#0284C7',
      liquidColor: '#0EA5E9',
      capColor: '#0A0D12',
      collarColor: '#CBD5E1',
      accentColor: '#E2E8F0',
      finish: 'clear_glass',
      glassOpacity: 0.52,
      capRoughness: 0.32,
      capMetalness: 0.3,
      labelTheme: 'minimal_white',
      isTranslucentBody: true,
    };
  }

  if (name.includes('vulcan feu')) {
    return {
      archetype: 'fa_vulcan_feu',
      modelLabel: 'French Avenue Vulcan Feu · Volcanic Obsidian & Amber Relief',
      bodyColor: '#181418',
      glassTint: '#D97706',
      liquidColor: '#EA580C',
      capColor: '#B4882A',
      collarColor: '#D4AF37',
      accentColor: '#F59E0B',
      finish: 'smoked_glass',
      glassOpacity: 0.62,
      capRoughness: 0.18,
      capMetalness: 0.94,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
    };
  }

  if (name.includes('marwa') || house.includes('arabiyat')) {
    return {
      archetype: 'arabiyat_marwa',
      modelLabel: 'Arabiyat Prestige Marwa · Architectural Glass & Champagne Collar',
      bodyColor: '#0E243D',
      glassTint: '#38BDF8',
      liquidColor: '#7DD3FC',
      capColor: '#CBD5E1',
      collarColor: '#E6CFA0',
      accentColor: '#E2E8F0',
      finish: 'clear_glass',
      glassOpacity: 0.42,
      capRoughness: 0.2,
      capMetalness: 0.9,
      labelTheme: 'minimal_white',
      isTranslucentBody: true,
    };
  }

  // 38. Mykonos Extrait Collection (Architectural Minimalist Decanter)
  if (house.includes('mykonos')) {
    const isDark = name.includes('bonfire') || name.includes('rocks');
    const isAzuur = name.includes('inception') || name.includes('empire') || name.includes('glitch');
    const isGreen = name.includes('sorrento');
    return {
      archetype: 'atelier_prism',
      modelLabel: `Mykonos ${bottle.name} · Extrait Kristalkubus`,
      bodyColor: isDark ? '#1F140E' : '#F8FAFC',
      glassTint: isAzuur ? '#38BDF8' : isGreen ? '#84CC16' : liquid,
      liquidColor: liquid,
      capColor: isDark ? '#B4882A' : '#11151E',
      collarColor: '#D4AF37',
      accentColor: liquid,
      finish: 'clear_glass',
      glassOpacity: 0.46,
      capRoughness: 0.16,
      capMetalness: 0.88,
      labelTheme: isDark ? 'gold_dark' : 'minimal_white',
      isTranslucentBody: true,
      customShape: isDark ? 'square_tumbler' : 'rectangular_apothecary',
    };
  }

  // 39. Extended Afnan Editions (Rare Reef, Historic Sahara, Stardust, Rare Carbon, 9 AM Dive, Catalog)
  if (house.includes('afnan')) {
    const isRareCarbon = name.includes('carbon');
    const isRareReef = name.includes('reef');
    const isSahara = name.includes('sahara');
    const isDive = name.includes('9 am') || name.includes('9am');
    if (isRareCarbon || isRareReef) {
      return {
        archetype: 'atelier_prism',
        modelLabel: isRareReef
          ? 'Afnan Rare Reef · Smaragd Sculpted Extrait'
          : 'Afnan Rare Carbon · Mat-Zwart & Leeraccent',
        bodyColor: isRareReef ? '#064E3B' : '#12151C',
        glassTint: isRareReef ? '#10B981' : '#334155',
        liquidColor: liquid,
        capColor: isRareReef ? '#D4AF37' : '#0B0E14',
        collarColor: '#CBD5E1',
        accentColor: liquid,
        finish: isRareReef ? 'smoked_glass' : 'matte_lacquer',
        glassOpacity: isRareReef ? 0.54 : 0.88,
        capRoughness: 0.28,
        capMetalness: 0.65,
        labelTheme: isRareReef ? 'emerald_silver' : 'silver_dark',
        isTranslucentBody: isRareReef,
        customShape: 'sculpted_angular',
      };
    }
    if (isSahara) {
      return {
        archetype: 'pdm_crest',
        modelLabel: 'Afnan Historic Sahara · Brons-Goud Extrait',
        bodyColor: '#9A5B25',
        glassTint: '#D97706',
        liquidColor: '#B45309',
        capColor: '#D4AF37',
        collarColor: '#D4AF37',
        accentColor: '#FDE68A',
        finish: 'metallic',
        glassOpacity: 0.88,
        capRoughness: 0.18,
        capMetalness: 0.92,
        labelTheme: 'gold_dark',
        isTranslucentBody: false,
      };
    }
    if (isDive) {
      return {
        archetype: 'afnan_9pm',
        modelLabel: 'Afnan 9 AM Dive · Azuur & Zilver Flacon',
        bodyColor: '#0369A1',
        glassTint: '#0EA5E9',
        liquidColor: '#38BDF8',
        capColor: '#CBD5E1',
        collarColor: '#E2E8F0',
        accentColor: '#7DD3FC',
        finish: 'smoked_glass',
        glassOpacity: 0.56,
        capRoughness: 0.2,
        capMetalness: 0.88,
        labelTheme: 'cobalt_silver',
        isTranslucentBody: true,
      };
    }
    return {
      archetype: 'atelier_prism',
      modelLabel: `Afnan ${bottle.name} · UAE Signature Flacon`,
      bodyColor: '#161B26',
      glassTint: liquid,
      liquidColor: liquid,
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: liquid,
      finish: 'smoked_glass',
      glassOpacity: 0.52,
      capRoughness: 0.22,
      capMetalness: 0.88,
      labelTheme: 'gold_dark',
      isTranslucentBody: true,
      customShape: 'faceted_decanter',
    };
  }

  // 40. Giorgio Armani Code & Designer / Swiss Arabian / Karl Lagerfeld / Jimmy Choo / Tommy / Van Gils
  if (name.includes('armani code')) {
    return {
      archetype: 'atelier_prism',
      modelLabel: 'Giorgio Armani Code · Obsidiaan Cilinder',
      bodyColor: '#0B0E16',
      glassTint: '#1E293B',
      liquidColor: '#334155',
      capColor: '#0A0D12',
      collarColor: '#CBD5E1',
      accentColor: '#94A3B8',
      finish: 'gloss_lacquer',
      glassOpacity: 0.86,
      capRoughness: 0.22,
      capMetalness: 0.72,
      labelTheme: 'silver_dark',
      isTranslucentBody: true,
      customShape: 'cylindrical',
    };
  }

  if (house.includes('swiss arabian') || name.includes('shaghaf')) {
    return {
      archetype: 'nishane_cube',
      modelLabel: 'Swiss Arabian Shaghaf Oud · Gouden Monoliet',
      bodyColor: '#D4AF37',
      glassTint: '#F59E0B',
      liquidColor: '#B45309',
      capColor: '#D4AF37',
      collarColor: '#FDE68A',
      accentColor: '#FDE68A',
      finish: 'metallic',
      glassOpacity: 0.96,
      capRoughness: 0.14,
      capMetalness: 0.96,
      labelTheme: 'gold_dark',
      isTranslucentBody: false,
    };
  }

  // 41. House of Thêom & Jawhara
  if (house.includes('thêom') || house.includes('theom') || house.includes('jawhara') || name.includes('midnight cherry') || name.includes('jawhara')) {
    return {
      archetype: 'theom_cherry',
      modelLabel: `${bottle.house} ${bottle.name} · Facet Karaf`,
      bodyColor: name.includes('cherry') ? '#691224' : '#451A03',
      glassTint: liquid,
      liquidColor: liquid,
      capColor: '#D4AF37',
      collarColor: '#D4AF37',
      accentColor: '#FDE68A',
      finish: 'smoked_glass',
      glassOpacity: 0.58,
      capRoughness: 0.18,
      capMetalness: 0.92,
      labelTheme: name.includes('cherry') ? 'crimson_gold' : 'gold_dark',
      isTranslucentBody: true,
    };
  }

  // 42. Custom / Atelier Prism Fallback (incl. Karl Lagerfeld, Jimmy Choo, Tommy, Van Gils)
  return {
    archetype: 'atelier_prism',
    modelLabel: `${bottle.house} · Atelier Kristalprisma`,
    bodyColor: '#161B26',
    glassTint: liquid,
    liquidColor: liquid,
    capColor: '#1A202C',
    collarColor: '#D4AF37',
    accentColor: liquid,
    finish: 'clear_glass',
    glassOpacity: 0.44,
    capRoughness: 0.22,
    capMetalness: 0.88,
    labelTheme: 'gold_dark',
    isTranslucentBody: true,
    customShape: name.includes('vetiver') || name.includes('tommy') || name.includes('aqua')
      ? 'rectangular_apothecary'
      : 'faceted_decanter',
  };
}
