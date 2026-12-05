import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowUpRight,
  Clock,
  Droplets,
  Flame,
  Layers,
  Minus,
  Plus,
  Sparkles,
  Wind,
} from 'lucide-react';
import { Fragrance, LayeringTierResult } from '../types/fragrance';
import {
  ALL_LAYERING_PROFILES,
  BASE_ANCHOR_PROFILES,
  CuratedLayeringProfile,
  ROTATION_CLASSICS_PROFILES,
  TOP_LIFT_PROFILES,
  evaluateBaseTopLiftSynergy,
} from '../data/middleEastLayeringSystem';
import {
  AnimatedText,
  FadeIn,
  GhostPillButton,
  Magnet,
  ScentLabPrimaryButton,
} from './showcase/MotionPrimitives';
import { UnifiedCausticStage3D } from './UnifiedCausticStage3D';
import { MacerationVaultPanel } from './MacerationVaultPanel';
import { NicheBenchmarkRadar } from './NicheBenchmarkRadar';

import heroFlaconImg from '../assets/images/hero_scentlab_flacon_1796399225097.jpg';
import moodFreshImg from '../assets/images/mood_fresh_citrus_1795964453235.jpg';
import moodAmberImg from '../assets/images/mood_warm_amber_1795964455183.jpg';
import moodDarkOudImg from '../assets/images/mood_dark_oud_leather_1795964455188.jpg';
import moodWoodyImg from '../assets/images/mood_woody_green_1795964455553.jpg';
import labelParchmentImg from '../assets/images/vintage_parchment_label_1795982822063.jpg';
import labelObsidianImg from '../assets/images/vintage_obsidian_label_1795982822034.jpg';
import labelCrimsonImg from '../assets/images/vintage_crimson_label_1795982823631.jpg';
import labelEmeraldImg from '../assets/images/vintage_emerald_label_1795982823710.jpg';

const BOUTIQUE_VAULT_IMG = '/assets/aistudio/IMG_8779_03d29778.jpeg';

export type StudioTargetTab =
  | 'layering4d'
  | 'heritage'
  | 'lab'
  | 'quiz'
  | 'matrix'
  | 'tester'
  | 'concentration';

interface StudioShowcaseViewProps {
  bottles: Fragrance[];
  partnerLookup: Record<string, Fragrance>;
  firstSprayDates: Record<string, string>;
  onSetFirstSprayDate: (bottleId: string, isoDate: string | null) => void;
  onOpenBottleInLab: (bottleId: string) => void;
  onOpenCombinationInLab: (
    baseId: string,
    pairing: LayeringTierResult
  ) => void;
  onNavigateTab: (tab: StudioTargetTab) => void;
}

interface ResilientImgProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
  lazy?: boolean;
}

const ResilientImg: React.FC<ResilientImgProps> = ({
  src,
  alt,
  className = '',
  fallbackGradient = 'linear-gradient(135deg, #1b1815 0%, #0c0c0c 100%)',
  lazy = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center ${className}`}
        style={{ background: fallbackGradient }}
      >
        <Droplets className="w-8 h-8 text-[#BBCCD7]/45" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

function buildFallbackProfile(
  bottle: Fragrance,
  role: 'base_anchor' | 'top_lift'
): CuratedLayeringProfile {
  return {
    id: bottle.id,
    role,
    roleLabel: role === 'base_anchor' ? 'Custom Base Anchor' : 'Custom Top-Lift',
    subtitle: bottle.notes.slice(0, 4).join(', ') || bottle.concentration,
    defaultSprays: role === 'base_anchor' ? 2 : 3,
    maxSafeSprays: role === 'base_anchor' ? 4 : 5,
    longevityLabel: role === 'base_anchor' ? '10–12 uur' : '6–8 uur',
    projectionLabel: bottle.temp === 'Fris' ? 'Helder & luchtig' : 'Warm & diep',
    placementCore:
      role === 'base_anchor'
        ? 'Midden-borstbeen en onder kraaglijn'
        : 'Halszijden, nek en schouderlijn',
    characterHighlight: `${bottle.house} ${bottle.name}`,
  };
}

type MarqueeTile =
  | {
      kind: 'visual';
      key: string;
      bottle: Fragrance;
      image: string;
      badge: string;
    }
  | {
      kind: 'note_profile';
      key: string;
      title: string;
      subtitle: string;
      notes: string[];
      accentHex: string;
      bottleId: string;
      roleTag: string;
    }
  | {
      kind: 'timeline';
      key: string;
      hourLabel: string;
      phaseLabel: string;
      basePct: number;
      topPct: number;
      sillageMeters: number;
      summary: string;
    };

interface StickyLayeringCardData {
  indexLabel: string;
  occasionTag: string;
  title: string;
  base: Fragrance;
  top: Fragrance;
  spraySpec: string;
  bridgeSummary: string;
  thermalNote: string;
  primaryImage: string;
  secondaryImage: string;
  heroImage: string;
}

interface StickySignatureCardProps {
  card: StickyLayeringCardData;
  index: number;
  totalCards: number;
  onLoadInHeroStage: (baseId: string, topId: string) => void;
  onOpenFull3DLab: (base: Fragrance, top: Fragrance) => void;
}

const StickySignatureCard: React.FC<StickySignatureCardProps> = ({
  card,
  index,
  totalCards,
  onLoadInHeroStage,
  onOpenFull3DLab,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'start start'],
  });

  const targetScale = 1 - (totalCards - 1 - index) * 0.03;
  const scale = useTransform(scrollYProgress, [0, 1], [1, targetScale]);

  return (
    <div
      ref={containerRef}
      className="sticky"
      style={{ top: `${96 + index * 28}px` }}
    >
      <motion.article
        style={{ scale }}
        className="h-[85vh] min-h-[540px] max-h-[820px] rounded-[40px] sm:rounded-[50px] md:rounded-[60px] border-2 border-[#D7E2EA] bg-[#0C0C0C] p-5 sm:p-7 md:p-9 flex flex-col justify-between gap-4 sm:gap-6 shadow-[0_30px_80px_rgba(0,0,0,0.88)]"
      >
        {/* Top Row: Number, Occasion/Title, GhostPillButton CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <span
              className="font-black leading-none text-[#D7E2EA] shrink-0"
              style={{ fontSize: 'clamp(2.5rem, 6vw, 4.75rem)' }}
            >
              {card.indexLabel}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75 truncate">
                {card.occasionTag} · {card.spraySpec}
              </p>
              <h3
                className="font-black uppercase tracking-tight text-[#D7E2EA] truncate leading-tight"
                style={{ fontSize: 'clamp(1.25rem, 3vw, 2.35rem)' }}
              >
                {card.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#D7E2EA]/75 truncate">
                {card.base.house} {card.base.name} + {card.top.house} {card.top.name}
              </p>
            </div>
          </div>

          <GhostPillButton
            label="LOAD IN 3D LAB"
            onClick={() => onLoadInHeroStage(card.base.id, card.top.id)}
          />
        </div>

        {/* Bottom Two-Column Bento Grid: 40% Left Stacked / 60% Right Tall */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5 flex flex-col gap-3 sm:gap-4 min-h-0">
            {/* Top-left card: Base Anchor Notes */}
            <div className="h-[clamp(130px,15.5vw,210px)] rounded-[30px] sm:rounded-[40px] md:rounded-[48px] overflow-hidden relative border border-[#D7E2EA]/18 bg-[#121215]">
              <ResilientImg
                src={card.primaryImage}
                alt={`${card.base.name} base accord`}
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/55 to-transparent p-4 sm:p-5 flex flex-col justify-end">
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#f4d97c]">
                  Base Anchor · {card.base.concentration}
                </span>
                <p className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                  {card.base.name}
                </p>
                <p className="text-[11px] font-mono text-[#D7E2EA]/75 truncate">
                  {card.base.notes.slice(0, 4).join(' · ')}
                </p>
              </div>
            </div>

            {/* Bottom-left card: Top-Lift Thermal Bridge */}
            <div className="flex-1 min-h-[140px] rounded-[30px] sm:rounded-[40px] md:rounded-[48px] overflow-hidden relative border border-[#D7E2EA]/18 bg-[#121215]">
              <ResilientImg
                src={card.secondaryImage}
                alt={`${card.top.name} top-lift layer`}
                className="w-full h-full object-cover opacity-65"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/75 to-black/30 p-4 sm:p-5 flex flex-col justify-end gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#7dd3fc]">
                  Top-Lift · {card.top.name}
                </span>
                <p className="text-xs sm:text-sm text-[#D7E2EA]/90 line-clamp-2 leading-snug">
                  {card.bridgeSummary}
                </p>
                <p className="text-[11px] font-mono text-[#BBCCD7]/70 truncate">
                  {card.thermalNote}
                </p>
              </div>
            </div>
          </div>

          {/* Right 60% Tall Studio Visual Card */}
          <div
            onClick={() => onLoadInHeroStage(card.base.id, card.top.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onLoadInHeroStage(card.base.id, card.top.id);
              }
            }}
            className="md:col-span-7 min-h-[220px] rounded-[30px] sm:rounded-[40px] md:rounded-[48px] overflow-hidden relative border border-[#D7E2EA]/20 bg-[#121215] group cursor-pointer"
          >
            <ResilientImg
              src={card.heroImage}
              alt={`${card.title} — ${card.base.name} + ${card.top.name}`}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C]/92 via-[#0C0C0C]/30 to-black/30 p-5 sm:p-7 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3.5 py-1 rounded-full bg-[#0C0C0C]/80 border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]">
                  {card.occasionTag}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenFull3DLab(card.base, card.top);
                  }}
                  title="Open volledig in 3D Lab werkblad"
                  className="w-10 h-10 rounded-full bg-[#0C0C0C]/75 border border-[#D7E2EA]/30 flex items-center justify-center text-[#D7E2EA] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="w-5 h-5" />
                </button>
              </div>

              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#BBCCD7] mb-1">
                  {card.spraySpec} · Real-Time Dual Caustic Stage
                </p>
                <p className="text-lg sm:text-2xl font-bold uppercase tracking-tight text-white">
                  Projecteer {card.base.name} + {card.top.name} direct op het 3D-podium
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.article>
    </div>
  );
};

export const StudioShowcaseView: React.FC<StudioShowcaseViewProps> = ({
  bottles,
  firstSprayDates,
  onSetFirstSprayDate,
  onOpenBottleInLab,
  onOpenCombinationInLab,
  onNavigateTab,
}) => {
  const catalogBottles = useMemo(
    () => bottles.filter((b) => !b.isPartnerOnly),
    [bottles]
  );

  const byId = useMemo(() => {
    const map = new Map<string, Fragrance>();
    for (const b of catalogBottles) {
      map.set(b.id, b);
    }
    return map;
  }, [catalogBottles]);

  // Curated UAE Base-Heavy Anchors (all 4) & Top-Lifts (all 3)
  const baseAnchors = useMemo(
    () =>
      BASE_ANCHOR_PROFILES.map((p) => byId.get(p.id)).filter(
        (b): b is Fragrance => Boolean(b)
      ),
    [byId]
  );

  const topLifts = useMemo(
    () =>
      TOP_LIFT_PROFILES.map((p) => byId.get(p.id)).filter(
        (b): b is Fragrance => Boolean(b)
      ),
    [byId]
  );

  // Everyday Classics rotation (Boss Limited, Coach Green, La Rive Extreme, La Rive Heroic)
  const everydayClassics = useMemo(
    () =>
      ROTATION_CLASSICS_PROFILES.map((p) => byId.get(p.id)).filter(
        (b): b is Fragrance => Boolean(b)
      ),
    [byId]
  );

  // User-created custom bottles (+ NIEUWE FLES)
  const customCreatedBottles = useMemo(
    () => catalogBottles.filter((b) => b.provenance === 'custom'),
    [catalogBottles]
  );

  const [heroStageMode, setHeroStageMode] = useState<'solo' | 'dual'>('solo');
  const [heroSoloId, setHeroSoloId] = useState<string>('fa-liquid-brun');
  const [heroBaseId, setHeroBaseId] = useState<string>('fa-liquid-brun');
  const [heroTopId, setHeroTopId] = useState<string>('alhambra-jean-lowe-azure');
  const [showEverydayClassics, setShowEverydayClassics] = useState(false);

  const [baseSprays, setBaseSprays] = useState(2);
  const [topSprays, setTopSprays] = useState(3);

  const activeHeroBase = useMemo(
    () => byId.get(heroBaseId) || baseAnchors[0] || catalogBottles[0],
    [byId, heroBaseId, baseAnchors, catalogBottles]
  );

  const activeHeroTop = useMemo(
    () => byId.get(heroTopId) || topLifts[0] || catalogBottles[1] || activeHeroBase,
    [byId, heroTopId, topLifts, catalogBottles, activeHeroBase]
  );

  const activeSoloBottle = useMemo(
    () => byId.get(heroSoloId) || activeHeroBase,
    [byId, heroSoloId, activeHeroBase]
  );

  // Automatically surface custom bottles if user adds one while in showcase
  useEffect(() => {
    if (customCreatedBottles.length > 0) {
      const latest = customCreatedBottles[0];
      setHeroSoloId(latest.id);
    }
  }, [customCreatedBottles.length]);

  const activeBaseProfile = useMemo(
    () =>
      ALL_LAYERING_PROFILES.find((p) => p.id === activeHeroBase?.id) ||
      buildFallbackProfile(activeHeroBase, 'base_anchor'),
    [activeHeroBase]
  );

  const activeTopProfile = useMemo(
    () =>
      ALL_LAYERING_PROFILES.find((p) => p.id === activeHeroTop?.id) ||
      buildFallbackProfile(activeHeroTop, 'top_lift'),
    [activeHeroTop]
  );

  const heroSynergy = useMemo(() => {
    if (!activeHeroBase || !activeHeroTop) return null;
    return evaluateBaseTopLiftSynergy(
      activeHeroBase,
      activeHeroTop,
      activeBaseProfile,
      activeTopProfile,
      baseSprays,
      topSprays,
      2.0,
      'golden'
    );
  }, [
    activeHeroBase,
    activeHeroTop,
    activeBaseProfile,
    activeTopProfile,
    baseSprays,
    topSprays,
  ]);

  const handleSelectBottlePill = (bottle: Fragrance) => {
    setHeroSoloId(bottle.id);
    const curated = ALL_LAYERING_PROFILES.find((p) => p.id === bottle.id);
    if (curated?.role === 'top_lift' || (!curated && bottle.temp === 'Fris')) {
      setHeroTopId(bottle.id);
    } else {
      setHeroBaseId(bottle.id);
    }
  };

  const handleLoadPairIntoHeroStage = (baseId: string, topId: string) => {
    setHeroBaseId(baseId);
    setHeroTopId(topId);
    setHeroSoloId(baseId);
    setHeroStageMode('dual');
    const heroEl = document.getElementById('hero-studio-stage');
    if (heroEl) {
      heroEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Scroll-driven opposing horizontal marquee offset
  const marqueeRef = useRef<HTMLElement | null>(null);
  const [marqueeOffset, setMarqueeOffset] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const updateOffset = () => {
      const el = marqueeRef.current;
      if (!el) return;
      const sectionTop = el.offsetTop;
      const raw = (window.scrollY - sectionTop + window.innerHeight) * 0.3;
      setMarqueeOffset(raw);
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateOffset);
    };

    updateOffset();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Build Dual-Track Marquee items mixing studio close-ups, raw note profiles, and 12h Wear Timeline cards
  const { row1Tripled, row2Tripled } = useMemo(() => {
    const milestones = [
      { h: 0, label: '0h · Opening Spray' },
      { h: 2, label: '2h · Heart Emergence' },
      { h: 6, label: '6h · Warm Dry-Down' },
      { h: 10, label: '10h+ · Skin Persistence' },
    ];

    const timelineTiles: MarqueeTile[] =
      activeHeroBase && activeHeroTop
        ? milestones.map((m) => {
            const evalAtHour = evaluateBaseTopLiftSynergy(
              activeHeroBase,
              activeHeroTop,
              activeBaseProfile,
              activeTopProfile,
              baseSprays,
              topSprays,
              m.h,
              'golden'
            );
            return {
              kind: 'timeline',
              key: `tl-${m.h}-${activeHeroBase.id}-${activeHeroTop.id}`,
              hourLabel: m.label,
              phaseLabel: evalAtHour.sillageLabel,
              basePct: evalAtHour.baseIntensityPct,
              topPct: evalAtHour.topIntensityPct,
              sillageMeters: evalAtHour.sillageRadiusMeters,
              summary: evalAtHour.phaseDescription,
            };
          })
        : [];

    const noteProfiles: MarqueeTile[] = [
      {
        kind: 'note_profile',
        key: 'np-bourbon',
        title: 'Bourbon Vanilla & Praliné',
        subtitle: 'Liquid Brun · French Avenue',
        notes: ['Bourbon Vanille', 'Kaneel', 'Kardemom', 'Guaiachout'],
        accentHex: '#B45309',
        bottleId: 'fa-liquid-brun',
        roleTag: 'Base Anchor · 01',
      },
      {
        kind: 'note_profile',
        key: 'np-cognac',
        title: 'Cognac & Raspberry Extrait',
        subtitle: 'Royal Blend Séquoia · Extrait',
        notes: ['Boozy Cognac', 'Framboos', 'Eikenmos', 'Sandelhout'],
        accentHex: '#7C2D12',
        bottleId: 'fa-royal-blend-sequoia',
        roleTag: 'Base Anchor · 02',
      },
      {
        kind: 'note_profile',
        key: 'np-qahwa',
        title: 'Roasted Qahwa Coffee',
        subtitle: 'Khamrah Qahwa · Lattafa',
        notes: ['Gebrande Koffie', 'Dadels', 'Tonka', 'Benzoë'],
        accentHex: '#92400E',
        bottleId: 'lattafa-khamrah-qahwa',
        roleTag: 'Base Anchor · 04',
      },
      {
        kind: 'note_profile',
        key: 'np-mandarin',
        title: 'Mandarin & Fresh Ginger',
        subtitle: 'Jean Lowe Azure · Maison Alhambra',
        notes: ['Mandarijn', 'Bergamot', 'Verse Gember', 'Ambergris'],
        accentHex: '#0EA5E9',
        bottleId: 'alhambra-jean-lowe-azure',
        roleTag: 'Top-Lift · 01',
      },
      {
        kind: 'note_profile',
        key: 'np-blacktea',
        title: 'Black Tea & Ambroxan',
        subtitle: 'Marwa · Arabiyat Prestige',
        notes: ['Zwarte Thee', 'Gember', 'Bergamot', 'Ambroxan'],
        accentHex: '#38BDF8',
        bottleId: 'arabiyat-marwa',
        roleTag: 'Top-Lift · 03',
      },
    ];

    const visualPool: Array<{ id: string; img: string; badge: string }> = [
      { id: 'fa-liquid-brun', img: moodAmberImg, badge: 'Base Anchor · 12h+ Warmth' },
      { id: 'alhambra-jean-lowe-azure', img: moodFreshImg, badge: 'Top-Lift · Crisp Citrus' },
      { id: 'fa-royal-blend-sequoia', img: heroFlaconImg, badge: 'Extrait · Boozy Cognac' },
      { id: 'fa-vulcan-feu', img: labelCrimsonImg, badge: 'Top-Lift · Mango Fire' },
      { id: 'lattafa-khamrah-qahwa', img: moodDarkOudImg, badge: 'Base Anchor · Arabica Qahwa' },
      { id: 'arabiyat-marwa', img: labelObsidianImg, badge: 'Top-Lift · Tea & Ambroxan' },
      { id: 'lattafa-asad-bourbon', img: BOUTIQUE_VAULT_IMG, badge: 'Base Anchor · Spiced Amber' },
      { id: 'coach-green', img: moodWoodyImg, badge: 'Everyday · Green Kiwi' },
    ];

    const visualTiles: MarqueeTile[] = visualPool
      .map((entry, idx) => {
        const b = byId.get(entry.id) || catalogBottles[idx % Math.max(1, catalogBottles.length)];
        if (!b) return null;
        return {
          kind: 'visual' as const,
          key: `vis-${entry.id}-${idx}`,
          bottle: b,
          image: entry.img,
          badge: entry.badge,
        };
      })
      .filter((t): t is Extract<MarqueeTile, { kind: 'visual' }> => Boolean(t));

    const r1: MarqueeTile[] = [
      visualTiles[0],
      timelineTiles[0],
      noteProfiles[0],
      visualTiles[1],
      timelineTiles[1],
      noteProfiles[3],
      visualTiles[2],
    ].filter(Boolean);

    const r2: MarqueeTile[] = [
      noteProfiles[1],
      visualTiles[4],
      timelineTiles[2],
      noteProfiles[4],
      visualTiles[5],
      timelineTiles[3],
      noteProfiles[2],
      visualTiles[3],
    ].filter(Boolean);

    return {
      row1Tripled: [...r1, ...r1, ...r1],
      row2Tripled: [...r2, ...r2, ...r2],
    };
  }, [
    activeHeroBase,
    activeHeroTop,
    activeBaseProfile,
    activeTopProfile,
    baseSprays,
    topSprays,
    byId,
    catalogBottles,
  ]);

  // 3 Sticky-Stacking Layering Combinations
  const stickyLayeringCards: StickyLayeringCardData[] = useMemo(() => {
    const seq = byId.get('fa-royal-blend-sequoia') || activeHeroBase;
    const azure = byId.get('alhambra-jean-lowe-azure') || activeHeroTop;
    const brun = byId.get('fa-liquid-brun') || activeHeroBase;
    const vulcan = byId.get('fa-vulcan-feu') || activeHeroTop;
    const qahwa = byId.get('lattafa-khamrah-qahwa') || activeHeroBase;
    const marwa = byId.get('arabiyat-marwa') || activeHeroTop;

    return [
      {
        indexLabel: '01',
        occasionTag: 'Crisp Winter Daytime / Office',
        title: 'COGNAC & MANDARIN LIFT',
        base: seq,
        top: azure,
        spraySpec: '1× Sternum Base · 3× Neck/Collar Lift',
        bridgeSummary:
          'Sprankelende mandarijn en scherpe gember uit Jean Lowe Azure openen het boozy cognac-framboos Extrait van Séquoia voor gecontroleerde dag-projectie.',
        thermalNote: 'Borstbeen (1× Séquoia) + Halszijden & pols (3× Azure)',
        primaryImage: moodDarkOudImg,
        secondaryImage: moodFreshImg,
        heroImage: heroFlaconImg,
      },
      {
        indexLabel: '02',
        occasionTag: 'Evening & Cold Night Projection',
        title: 'BOURBON & FIERY GINGER',
        base: brun,
        top: vulcan,
        spraySpec: '2× Chest Base · 3× Collar/Neck Lift',
        bridgeSummary:
          'Sappige mango en gember uit Vulcan Feu elektrificeren de romige bourbon vanille en praliné van Liquid Brun tot een magnetische avondsillage.',
        thermalNote: 'Midden-borst (2× Liquid Brun) + Schouder & kraag (3× Vulcan Feu)',
        primaryImage: moodAmberImg,
        secondaryImage: labelCrimsonImg,
        heroImage: BOUTIQUE_VAULT_IMG,
      },
      {
        indexLabel: '03',
        occasionTag: 'Deep Cold Weather & Long Sillage',
        title: 'QAHWA & BLACK TEA CLARITY',
        base: qahwa,
        top: marwa,
        spraySpec: '2× Sternum Base · 3× Outerwear Lift',
        bridgeSummary:
          'Droge zwarte thee en zuiver ambroxan uit Marwa geven architecturale zuurstof aan de diep gebrande koffie, dadels en benzoë van Khamrah Qahwa.',
        thermalNote: 'Onder kledinglaag (2× Qahwa) + Buitenkraag (3× Marwa)',
        primaryImage: labelParchmentImg,
        secondaryImage: labelObsidianImg,
        heroImage: moodWoodyImg,
      },
    ];
  }, [byId, activeHeroBase, activeHeroTop]);

  const heritageEntries = [
    {
      num: '01',
      title: 'FRAGRANCE WORLD & FRENCH AVENUE',
      meta: 'Dubai, UAE · Prestige Extraction Line',
      description:
        'Luxe divisie uit Dubai gespecialiseerd in geconcentreerde hars- en gourmand-composities: Liquid Brun (bourbon vanille & praliné), Royal Blend Séquoia (cognac Extrait) en Vulcan Feu (mango & scherpe gember).',
      bottleId: 'fa-liquid-brun',
    },
    {
      num: '02',
      title: 'LATTAFA PERFUMES',
      meta: 'Dubai, UAE · Opgericht 1980 door Sheikh Shahid Ahmad',
      description:
        'Pijler van de Emiratische parfumerie met diepe Base-Heavy Anchors zoals Khamrah Qahwa (gebrande Arabica-koffie, dadels, tonka) en Asad Bourbon (gekruide zoete amber & bourbon vanille).',
      bottleId: 'lattafa-khamrah-qahwa',
    },
    {
      num: '03',
      title: 'MAISON ALHAMBRA',
      meta: 'Lattafa Sister House · Citrus & Mineral Lift',
      description:
        'Gespecialiseerd in heldere, snijdende Top-Lift profielen die zware winterbases moeiteloos verlichten—aangevoerd door Jean Lowe Azure met mandarijn, bergamot, verse gember en ambergris.',
      bottleId: 'alhambra-jean-lowe-azure',
    },
    {
      num: '04',
      title: 'ARABIYAT PRESTIGE & EVERYDAY ROTATION',
      meta: 'My Perfumes Group (1993) · European Classics',
      description:
        'Zwarte thee en transparante ambroxan-structuur van Arabiyat Prestige Marwa (Dubai), naast dagelijkse Europese rotatieklassiekers als Boss Bottled Limited, Coach Green en La Rive Extreme Story & Heroic Man.',
      bottleId: 'arabiyat-marwa',
    },
  ];

  const visiblePillBottles = useMemo(() => {
    const core = [...baseAnchors, ...topLifts];
    const extra = showEverydayClassics ? everydayClassics : [];
    const merged = [...customCreatedBottles, ...core, ...extra];
    const seen = new Set<string>();
    return merged.filter((b) => {
      if (seen.has(b.id)) return false;
      seen.add(b.id);
      return true;
    });
  }, [baseAnchors, topLifts, everydayClassics, showEverydayClassics, customCreatedBottles]);

  const activeStageBottle =
    heroStageMode === 'dual' ? activeHeroBase : activeSoloBottle;

  return (
    <div
      className="font-kanit bg-[#0C0C0C] text-[#D7E2EA]"
      style={{ overflowX: 'clip' }}
    >
      {/* 1. HERO 3D STUDIO STAGE */}
      <section
        id="hero-studio-stage"
        className="min-h-[calc(100vh-64px)] flex flex-col justify-between relative bg-[#0C0C0C]"
        style={{ overflowX: 'clip' }}
      >
        {/* Semantic Monumental H1 synced with Three.js refracted optical plane */}
        <h1 className="sr-only hero-heading text-[14vw] sm:text-[15vw] md:text-[16vw] lg:text-[17.5vw] font-black uppercase tracking-tight leading-none whitespace-nowrap w-full">
          SCENTLAB
        </h1>

        {/* Centerpiece Interactive 3D Caustic Pedestal wrapped in smooth drag-safe Magnet */}
        <div className="relative flex-1 flex flex-col items-center justify-center w-full pt-2">
          <Magnet
            padding={150}
            strength={3}
            activeTransition="transform 0.3s ease-out"
            inactiveTransition="transform 0.6s ease-in-out"
            className="w-full"
          >
            {activeStageBottle && (
              <UnifiedCausticStage3D
                mode={heroStageMode}
                bottle={activeStageBottle}
                partnerBottle={heroStageMode === 'dual' ? activeHeroTop : null}
                monumentalText="SCENTLAB"
                showMonumentalText={true}
                enableOrbit={true}
                enableZoom={false}
                lightingWarmth={heroSynergy?.lightingWarmth ?? 0.52}
                tiltDeg={14}
                backdropColorHex="#0C0C0C"
                textColorHex="#BBCCD7"
                onBottleClick={(id) => onOpenBottleInLab(id)}
                className="h-[440px] sm:h-[520px] lg:h-[590px]"
              />
            )}
          </Magnet>

          {/* Compact Mode Switcher + Magnet-wrapped Bottle Selector Strip */}
          <div className="relative z-20 -mt-2 mb-3 px-4 flex flex-col items-center gap-2.5 max-w-6xl w-full">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-full bg-[#131316] border border-[#D7E2EA]/20">
                <button
                  type="button"
                  onClick={() => setHeroStageMode('solo')}
                  className={`px-3.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider transition cursor-pointer whitespace-nowrap shrink-0 ${
                    heroStageMode === 'solo'
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'text-[#BBCCD7]/75 hover:text-white'
                  }`}
                >
                  SOLO STUDIO
                </button>
                <button
                  type="button"
                  onClick={() => setHeroStageMode('dual')}
                  className={`px-3.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider transition cursor-pointer whitespace-nowrap shrink-0 ${
                    heroStageMode === 'dual'
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                      : 'text-[#BBCCD7]/75 hover:text-white'
                  }`}
                >
                  DUAL CAUSTIC LAYERING
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowEverydayClassics((prev) => !prev)}
                className={`px-3.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  showEverydayClassics
                    ? 'bg-[#22c55e]/15 text-[#bbf7d0] border-[#22c55e]/45'
                    : 'bg-[#131316] text-[#BBCCD7]/75 border-[#D7E2EA]/20 hover:border-[#D7E2EA]/45'
                }`}
              >
                {showEverydayClassics
                  ? 'EVERYDAY CLASSICS: ON (4)'
                  : '+ EVERYDAY CLASSICS (4)'}
              </button>

              {heroStageMode === 'dual' && activeHeroBase && activeHeroTop && (
                <span className="px-3 py-1 rounded-full bg-[#131316] border border-[#D7E2EA]/15 text-[11px] font-mono text-[#D7E2EA]/85">
                  {activeHeroBase.name} × {activeHeroTop.name}
                </span>
              )}
            </div>

            <Magnet
              padding={60}
              strength={10}
              activeTransition="transform 0.25s ease-out"
              inactiveTransition="transform 0.5s ease-in-out"
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              {visiblePillBottles.map((item) => {
                const isSelected =
                  heroStageMode === 'dual'
                    ? activeHeroBase?.id === item.id || activeHeroTop?.id === item.id
                    : activeSoloBottle?.id === item.id;
                const role =
                  ALL_LAYERING_PROFILES.find((p) => p.id === item.id)?.role ||
                  (item.temp === 'Fris' ? 'top_lift' : 'base_anchor');
                const isCustom = item.provenance === 'custom';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectBottlePill(item)}
                    className={`px-3 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#D7E2EA] text-[#0C0C0C] border-[#D7E2EA] font-semibold'
                        : 'bg-[#131316]/90 text-[#D7E2EA]/80 border-[#D7E2EA]/18 hover:border-[#D7E2EA]/50'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: item.tint }}
                    />
                    <span>{item.name}</span>
                    <span
                      className={`text-[9px] uppercase px-1.5 py-0.2 rounded ${
                        isSelected
                          ? 'bg-[#0C0C0C]/15 text-[#0C0C0C]'
                          : role === 'top_lift'
                          ? 'text-[#7dd3fc]'
                          : 'text-[#f4d97c]'
                      }`}
                    >
                      {isCustom ? 'CUSTOM' : role === 'top_lift' ? 'LIFT' : 'BASE'}
                    </span>
                  </button>
                );
              })}
            </Magnet>
          </div>
        </div>

        {/* Hero Bottom Bar */}
        <div className="px-6 md:px-10 pb-7 sm:pb-8 md:pb-10 flex flex-wrap justify-between items-end relative z-20 gap-5">
          <FadeIn delay={0.35} y={20} className="flex flex-col gap-3">
            <p
              className="text-[#D7E2EA] font-light uppercase tracking-wide leading-snug max-w-[300px]"
              style={{ fontSize: 'clamp(0.75rem, 1.4vw, 1.5rem)' }}
            >
              A 3D PERFUME STUDIO CRAFTED FOR BASE-HEAVY + TOP-LIFT LAYERING &amp; SPATIAL SCENT
            </p>

            {/* Live Spray Ratio Stepper */}
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#131316] border border-[#D7E2EA]/20">
                <span className="text-[#f4d97c] uppercase tracking-wider">BASE</span>
                <button
                  type="button"
                  aria-label="Minder basis-sprays"
                  onClick={() => setBaseSprays((s) => Math.max(1, s - 1))}
                  className="w-5 h-5 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center hover:bg-[#D7E2EA]/15 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-3 text-center font-semibold text-white">{baseSprays}</span>
                <button
                  type="button"
                  aria-label="Meer basis-sprays"
                  onClick={() => setBaseSprays((s) => Math.min(4, s + 1))}
                  className="w-5 h-5 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center hover:bg-[#D7E2EA]/15 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#131316] border border-[#D7E2EA]/20">
                <span className="text-[#7dd3fc] uppercase tracking-wider">LIFT</span>
                <button
                  type="button"
                  aria-label="Minder top-lift sprays"
                  onClick={() => setTopSprays((s) => Math.max(1, s - 1))}
                  className="w-5 h-5 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center hover:bg-[#D7E2EA]/15 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-3 text-center font-semibold text-white">{topSprays}</span>
                <button
                  type="button"
                  aria-label="Meer top-lift sprays"
                  onClick={() => setTopSprays((s) => Math.min(5, s + 1))}
                  className="w-5 h-5 rounded-full border border-[#D7E2EA]/25 flex items-center justify-center hover:bg-[#D7E2EA]/15 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {heroSynergy && (
                <span className="px-3 py-1.5 rounded-full bg-[#131316] border border-[#D7E2EA]/15 text-[#BBCCD7]">
                  Sillage ~{heroSynergy.sillageRadiusMeters}m · Balans {heroSynergy.contrastBalancePct}%
                </span>
              )}
            </div>
          </FadeIn>

          <FadeIn delay={0.5} y={20}>
            <ScentLabPrimaryButton
              label="OPEN 3D LAB"
              onClick={() =>
                activeStageBottle
                  ? onOpenBottleInLab(activeStageBottle.id)
                  : onNavigateTab('lab')
              }
            />
          </FadeIn>
        </div>
      </section>

      {/* 2. OLFACTORY DUAL-TRACK SCROLL MARQUEE (#0C0C0C) */}
      <section
        ref={marqueeRef}
        className="bg-[#0C0C0C] pt-24 sm:pt-32 md:pt-40 pb-10 overflow-hidden"
      >
        <div className="flex flex-col gap-3">
          {/* Row 1 -> shifts RIGHT */}
          <div
            className="flex gap-3 w-max"
            style={{
              transform: `translate3d(${marqueeOffset - 200}px, 0, 0)`,
              willChange: 'transform',
            }}
          >
            {row1Tripled.map((tile, idx) => {
              if (tile.kind === 'visual') {
                return (
                  <button
                    key={`r1-${idx}-${tile.key}`}
                    type="button"
                    onClick={() => onOpenBottleInLab(tile.bottle.id)}
                    className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden relative group border border-[#D7E2EA]/15 bg-[#121215] text-left cursor-pointer"
                  >
                    <ResilientImg
                      src={tile.image}
                      alt={`${tile.bottle.house} ${tile.bottle.name}`}
                      lazy
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/65 border border-white/15 text-[#D7E2EA]">
                          {tile.badge}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full border border-white/35"
                          style={{ backgroundColor: tile.bottle.tint }}
                        />
                      </div>
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-widest text-[#BBCCD7]">
                          {tile.bottle.house}
                        </p>
                        <p className="text-lg font-bold text-white truncate">
                          {tile.bottle.name}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              }

              if (tile.kind === 'note_profile') {
                return (
                  <button
                    key={`r1-${idx}-${tile.key}`}
                    type="button"
                    onClick={() => onOpenBottleInLab(tile.bottleId)}
                    className="w-[420px] h-[270px] shrink-0 rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-6 flex flex-col justify-between text-left hover:border-[#D7E2EA]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-widest text-[#BBCCD7]/80">
                        {tile.roleTag}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: tile.accentHex }}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-mono text-[#BBCCD7]/65 uppercase tracking-wider">
                        {tile.subtitle}
                      </p>
                      <h3 className="text-2xl font-bold uppercase tracking-tight text-white mt-1">
                        {tile.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tile.notes.map((n) => (
                        <span
                          key={n}
                          className="px-2.5 py-1 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/15 text-[11px] font-mono text-[#D7E2EA]"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={`r1-${idx}-${tile.key}`}
                  type="button"
                  onClick={() => onNavigateTab('layering4d')}
                  className="w-[420px] h-[270px] shrink-0 rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-6 flex flex-col justify-between text-left hover:border-[#D7E2EA]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[#f4d97c]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{tile.hourLabel}</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#BBCCD7]">
                      ~{tile.sillageMeters}m · {tile.phaseLabel}
                    </span>
                  </div>

                  <p className="text-sm text-[#D7E2EA]/85 line-clamp-2 leading-relaxed">
                    {tile.summary}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#f4d97c]">
                        BASE ANCHOR {tile.basePct}%
                      </span>
                      <span className="text-[#7dd3fc]">
                        TOP-LIFT {tile.topPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0C0C0C] overflow-hidden flex">
                      <div
                        className="h-full bg-[#d4af37]"
                        style={{ width: `${Math.round((tile.basePct / (tile.basePct + tile.topPct)) * 100)}%` }}
                      />
                      <div
                        className="h-full bg-[#38bdf8]"
                        style={{ width: `${Math.round((tile.topPct / (tile.basePct + tile.topPct)) * 100)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Row 2 -> shifts LEFT */}
          <div
            className="flex gap-3 w-max"
            style={{
              transform: `translate3d(${-(marqueeOffset - 200)}px, 0, 0)`,
              willChange: 'transform',
            }}
          >
            {row2Tripled.map((tile, idx) => {
              if (tile.kind === 'visual') {
                return (
                  <button
                    key={`r2-${idx}-${tile.key}`}
                    type="button"
                    onClick={() => onOpenBottleInLab(tile.bottle.id)}
                    className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden relative group border border-[#D7E2EA]/15 bg-[#121215] text-left cursor-pointer"
                  >
                    <ResilientImg
                      src={tile.image}
                      alt={`${tile.bottle.house} ${tile.bottle.name}`}
                      lazy
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent p-5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/65 border border-white/15 text-[#D7E2EA]">
                          {tile.badge}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full border border-white/35"
                          style={{ backgroundColor: tile.bottle.tint }}
                        />
                      </div>
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-widest text-[#BBCCD7]">
                          {tile.bottle.house}
                        </p>
                        <p className="text-lg font-bold text-white truncate">
                          {tile.bottle.name}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              }

              if (tile.kind === 'note_profile') {
                return (
                  <button
                    key={`r2-${idx}-${tile.key}`}
                    type="button"
                    onClick={() => onOpenBottleInLab(tile.bottleId)}
                    className="w-[420px] h-[270px] shrink-0 rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-6 flex flex-col justify-between text-left hover:border-[#D7E2EA]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-widest text-[#BBCCD7]/80">
                        {tile.roleTag}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: tile.accentHex }}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-mono text-[#BBCCD7]/65 uppercase tracking-wider">
                        {tile.subtitle}
                      </p>
                      <h3 className="text-2xl font-bold uppercase tracking-tight text-white mt-1">
                        {tile.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tile.notes.map((n) => (
                        <span
                          key={n}
                          className="px-2.5 py-1 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/15 text-[11px] font-mono text-[#D7E2EA]"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={`r2-${idx}-${tile.key}`}
                  type="button"
                  onClick={() => onNavigateTab('layering4d')}
                  className="w-[420px] h-[270px] shrink-0 rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-6 flex flex-col justify-between text-left hover:border-[#D7E2EA]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[#7dd3fc]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{tile.hourLabel}</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#BBCCD7]">
                      ~{tile.sillageMeters}m · {tile.phaseLabel}
                    </span>
                  </div>

                  <p className="text-sm text-[#D7E2EA]/85 line-clamp-2 leading-relaxed">
                    {tile.summary}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#f4d97c]">
                        BASE ANCHOR {tile.basePct}%
                      </span>
                      <span className="text-[#7dd3fc]">
                        TOP-LIFT {tile.topPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0C0C0C] overflow-hidden flex">
                      <div
                        className="h-full bg-[#d4af37]"
                        style={{ width: `${Math.round((tile.basePct / (tile.basePct + tile.topPct)) * 100)}%` }}
                      />
                      <div
                        className="h-full bg-[#38bdf8]"
                        style={{ width: `${Math.round((tile.topPct / (tile.basePct + tile.topPct)) * 100)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. PHILOSOPHY & MACERATION SCROLL-REVEAL SECTION ("THE METHOD") */}
      <section
        id="showcase-method"
        className="min-h-screen px-5 sm:px-8 md:px-10 py-20 relative flex flex-col items-center justify-center overflow-hidden bg-[#0C0C0C]"
      >
        <div className="relative z-10 flex flex-col items-center gap-10 sm:gap-12 md:gap-14 max-w-5xl w-full">
          <FadeIn delay={0} y={40}>
            <h2
              className="hero-heading font-black uppercase leading-none tracking-tight text-center"
              style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
            >
              THE METHOD
            </h2>
          </FadeIn>

          <AnimatedText
            text="Base-Heavy + Top-Lift architectuur verankert diepe bourbon vanille, cognac, gebrande qahwa en warme amber op het borstbeen, terwijl snijdende mandarijn, scherpe gember, mango en zwarte thee hoog langs de halslijn projecteren."
            className="text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[560px] text-[clamp(1rem,2vw,1.35rem)]"
          />

          {/* Thermal Spray Placement Summary Strip */}
          {activeHeroBase && activeHeroTop && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl">
              <div className="rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-5 flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 flex items-center justify-center text-[#f4d97c] shrink-0">
                  <Flame className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-[#f4d97c]">
                    Thermal Chest Anchor ({baseSprays}× {activeHeroBase.name})
                  </p>
                  <p className="text-sm text-[#D7E2EA]/85 mt-1 leading-relaxed">
                    {activeBaseProfile.placementCore}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#D7E2EA]/15 bg-[#121215] p-5 flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 flex items-center justify-center text-[#7dd3fc] shrink-0">
                  <Wind className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-[#7dd3fc]">
                    Airflow Neck &amp; Collar Lift ({topSprays}× {activeHeroTop.name})
                  </p>
                  <p className="text-sm text-[#D7E2EA]/85 mt-1 leading-relaxed">
                    {activeTopProfile.placementCore}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Embedded Interactive Maceration & Batch Aging Vault */}
          {activeHeroBase && activeHeroTop && (
            <div className="obsidian-vault-wrap optical-instrument rounded-[28px] p-5 sm:p-7 w-full max-w-4xl">
              <MacerationVaultPanel
                baseBottle={activeHeroBase}
                topBottle={activeHeroTop}
                firstSprayDates={firstSprayDates}
                onSetFirstSprayDate={onSetFirstSprayDate}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <ScentLabPrimaryButton
              label="OPEN 4D LAYERING"
              onClick={() => onNavigateTab('layering4d')}
            />
            <GhostPillButton
              label="DISCOVERY QUIZ"
              onClick={() => onNavigateTab('quiz')}
            />
          </div>
        </div>
      </section>

      {/* 4. HOUSE & LINE HERITAGE SECTION (HIGH-CONTRAST WHITE BAND) */}
      <section
        id="showcase-heritage"
        className="bg-white text-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32"
      >
        <FadeIn delay={0} y={35}>
          <h2
            className="text-[#0C0C0C] font-black uppercase text-center leading-none tracking-tight mb-16 sm:mb-20 md:mb-28"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            HERITAGE
          </h2>
        </FadeIn>

        <div className="max-w-5xl mx-auto">
          {heritageEntries.map((entry, i) => (
            <FadeIn key={entry.num} delay={i * 0.1} y={24}>
              <button
                type="button"
                onClick={() => onNavigateTab('heritage')}
                className="w-full text-left border-t border-[#0C0C0C]/15 py-8 sm:py-10 md:py-12 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 md:gap-14 group cursor-pointer hover:bg-black/[0.02] px-3 rounded-2xl transition-colors"
              >
                <span
                  className="font-black text-[#0C0C0C] leading-none shrink-0 sm:w-[190px] md:w-[240px]"
                  style={{ fontSize: 'clamp(3rem, 10vw, 140px)' }}
                >
                  {entry.num}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#0C0C0C]/55">
                      {entry.meta}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-[#0C0C0C]/20 text-[#0C0C0C]/80 group-hover:bg-[#0C0C0C] group-hover:text-white transition-colors shrink-0">
                      <span>House Archive</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <h3
                    className="font-bold uppercase text-[#0C0C0C] tracking-tight mt-1"
                    style={{ fontSize: 'clamp(1.4rem, 3.2vw, 2.35rem)' }}
                  >
                    {entry.title}
                  </h3>
                  <p className="text-[#0C0C0C]/75 text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl mt-2">
                    {entry.description}
                  </p>
                </div>
              </button>
            </FadeIn>
          ))}
        </div>

        {/* Contrast Obsidian Frame for Niche vs. Arabian DNA Radar Comparison */}
        {activeHeroBase && activeHeroTop && (
          <div className="max-w-5xl mx-auto mt-16 sm:mt-20">
            <div className="obsidian-vault-wrap optical-instrument rounded-[32px] p-6 sm:p-8 text-[#D7E2EA]">
              <NicheBenchmarkRadar
                baseBottle={activeHeroBase}
                topBottle={activeHeroTop}
              />
            </div>
          </div>
        )}
      </section>

      {/* 5. STICKY-STACKING LAYERING COMBINATIONS SECTION (#0C0C0C) */}
      <section
        id="showcase-layering"
        className="bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] -mt-10 sm:-mt-12 md:-mt-14 relative z-10 px-5 sm:px-8 md:px-10 py-20 sm:py-28 md:py-36"
      >
        <FadeIn delay={0} y={35}>
          <h2
            className="hero-heading font-black uppercase text-center leading-none tracking-tight mb-16 sm:mb-20 md:mb-28"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            LAYERING
          </h2>
        </FadeIn>

        <div className="max-w-6xl mx-auto flex flex-col gap-12 sm:gap-16 pb-20">
          {stickyLayeringCards.map((card, index) => (
            <StickySignatureCard
              key={card.indexLabel}
              card={card}
              index={index}
              totalCards={stickyLayeringCards.length}
              onLoadInHeroStage={handleLoadPairIntoHeroStage}
              onOpenFull3DLab={(base, top) => {
                onOpenCombinationInLab(base.id, {
                  tier: 'BEST',
                  subtitle: card.title,
                  color: 'amber',
                  partner: top,
                  reason: card.bridgeSummary,
                  recommendationSource: 'scentlab_engine',
                  protocol: {
                    first: base,
                    second: top,
                    spraysFirst: card.spraySpec.split('·')[0]?.trim() || '2× Sternum Base',
                    spraysSecond: card.spraySpec.split('·')[1]?.trim() || '3× Neck Lift',
                    placementFirst: 'Borstbeen en sleutelbeen (onder kledinglaag)',
                    placementSecond: 'Halszijden, nek en schouderlijn',
                    waitTime: '2 minuten intrekken',
                    expectedDevelopment: card.bridgeSummary,
                    matchedGuideRule: null,
                    isExperimentalDisclaimer:
                      'Base-Heavy + Top-Lift architectuur vanuit ScentLab Studio.',
                    dataBasis: `${base.concentration} + ${top.concentration} Curated Protocol`,
                  },
                });
              }}
            />
          ))}
        </div>

        {/* Studio Closing Instrument Bar */}
        <div className="max-w-5xl mx-auto mt-10 pt-10 border-t border-[#D7E2EA]/15 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-[#D7E2EA]/85">
            <Sparkles className="w-5 h-5 text-[#BBCCD7] shrink-0" />
            <p className="text-sm sm:text-base">
              Verken alle {catalogBottles.length} flacons in het{' '}
              <strong className="text-white">3D Laboratorium</strong>, de{' '}
              <strong className="text-white">Excel Matrix</strong> of{' '}
              <strong className="text-white">Concentratie-analyse</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('matrix')}
              className="px-4 py-2 rounded-full border border-[#D7E2EA]/25 text-xs font-mono uppercase tracking-wider text-[#D7E2EA]/85 hover:bg-[#D7E2EA]/10 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Excel Matrix</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('concentration')}
              className="px-4 py-2 rounded-full border border-[#D7E2EA]/25 text-xs font-mono uppercase tracking-wider text-[#D7E2EA]/85 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
            >
              Concentratie
            </button>
            <ScentLabPrimaryButton
              label="OPEN 3D LAB"
              size="md"
              onClick={() => onNavigateTab('lab')}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
