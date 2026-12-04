import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Droplets, Sparkles } from 'lucide-react';
import { Fragrance, LayeringTierResult } from '../types/fragrance';
import { computeFourTiers } from '../utils/layeringEngine';
import {
  AnimatedText,
  ContactButton,
  FadeIn,
  LiveProjectButton,
  Magnet,
} from './showcase/MotionPrimitives';
import { CollectionShowcaseSection } from './CollectionShowcaseSection';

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
  | 'lab'
  | 'quiz'
  | 'matrix'
  | 'tester'
  | 'concentration';

interface StudioShowcaseViewProps {
  bottles: Fragrance[];
  partnerLookup: Record<string, Fragrance>;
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
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface MarqueeTileData {
  key: string;
  bottle: Fragrance;
  image: string;
  tag: string;
}

function pickMoodImageForBottle(bottle: Fragrance, index: number): string {
  const temp = bottle.temp;
  if (temp === 'Fris') return index % 2 === 0 ? moodFreshImg : moodWoodyImg;
  if (temp === 'Donker') return index % 2 === 0 ? moodDarkOudImg : labelObsidianImg;
  if (temp === 'Warm') return index % 2 === 0 ? moodAmberImg : labelCrimsonImg;
  const cycle = [
    BOUTIQUE_VAULT_IMG,
    moodWoodyImg,
    labelParchmentImg,
    moodAmberImg,
    labelEmeraldImg,
    moodFreshImg,
    moodDarkOudImg,
  ];
  return cycle[index % cycle.length];
}

interface SignatureCardData {
  indexLabel: string;
  category: string;
  base: Fragrance;
  pairing: LayeringTierResult;
  primaryImage: string;
  secondaryImage: string;
  heroImage: string;
}

interface StickySignatureCardProps {
  card: SignatureCardData;
  index: number;
  totalCards: number;
  onOpenCombinationInLab: (
    baseId: string,
    pairing: LayeringTierResult
  ) => void;
}

const StickySignatureCard: React.FC<StickySignatureCardProps> = ({
  card,
  index,
  totalCards,
  onOpenCombinationInLab,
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
      style={{ top: `${92 + index * 24}px` }}
    >
      <motion.article
        style={{ scale }}
        className="h-[82vh] min-h-[540px] max-h-[820px] rounded-[40px] sm:rounded-[50px] md:rounded-[60px] border-2 border-[#D7E2EA] bg-[#0C0C0C] p-4 sm:p-6 md:p-8 flex flex-col justify-between gap-4 sm:gap-6 shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <span
              className="font-black leading-none text-[#D7E2EA] shrink-0"
              style={{ fontSize: 'clamp(2.5rem, 6vw, 5rem)' }}
            >
              {card.indexLabel}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.22em] text-[#BBCCD7]/70 truncate">
                {card.category} · {card.base.concentration} +{' '}
                {card.pairing.partner.concentration}
              </p>
              <h3
                className="font-bold uppercase tracking-tight text-[#D7E2EA] truncate"
                style={{ fontSize: 'clamp(1.25rem, 3vw, 2.25rem)' }}
              >
                {card.base.house} × {card.pairing.partner.house}
              </h3>
              <p className="text-xs sm:text-sm text-[#D7E2EA]/70 truncate">
                {card.base.name} + {card.pairing.partner.name}
              </p>
            </div>
          </div>

          <LiveProjectButton
            label="Open in 3D Lab"
            onClick={() => onOpenCombinationInLab(card.base.id, card.pairing)}
          />
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5 flex flex-col gap-3 sm:gap-4 min-h-0">
            <div className="h-[clamp(130px,16vw,230px)] rounded-[28px] sm:rounded-[36px] md:rounded-[44px] overflow-hidden relative border border-white/10 bg-[#141414]">
              <ResilientImg
                src={card.primaryImage}
                alt={`${card.base.name} olfactorische sfeer`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4 flex flex-col justify-end">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#BBCCD7]">
                  Basisflacon · {card.base.temp}
                </span>
                <p className="text-sm font-semibold text-white truncate">
                  {card.base.name}
                </p>
              </div>
            </div>

            <div className="flex-1 min-h-[140px] rounded-[28px] sm:rounded-[36px] md:rounded-[44px] overflow-hidden relative border border-white/10 bg-[#141414]">
              <ResilientImg
                src={card.secondaryImage}
                alt={`${card.pairing.partner.name} label & accent`}
                className="w-full h-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/65 to-transparent p-4 sm:p-5 flex flex-col justify-end">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#BBCCD7]">
                  Layering Protocol · {card.pairing.tier}
                </span>
                <p className="text-xs sm:text-sm text-[#D7E2EA]/90 line-clamp-2 mt-1">
                  {card.pairing.reason}
                </p>
              </div>
            </div>
          </div>

          <div
            onClick={() => onOpenCombinationInLab(card.base.id, card.pairing)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenCombinationInLab(card.base.id, card.pairing);
              }
            }}
            className="md:col-span-7 min-h-[220px] rounded-[28px] sm:rounded-[36px] md:rounded-[44px] overflow-hidden relative border border-white/15 bg-[#121212] group cursor-pointer"
          >
            <ResilientImg
              src={card.heroImage}
              alt={`${card.base.name} en ${card.pairing.partner.name} 3D combinatie`}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C]/90 via-[#0C0C0C]/25 to-transparent p-5 sm:p-7 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]">
                  {card.pairing.recommendationSource === 'excel_matrix'
                    ? 'Excel Matrix Match'
                    : 'ScentLab Engine Match'}
                </span>
                <span className="w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-[#D7E2EA] group-hover:bg-[#D7E2EA] group-hover:text-[#0C0C0C] transition-colors">
                  <ArrowUpRight className="w-5 h-5" />
                </span>
              </div>

              <div>
                <p className="text-xs font-mono text-[#BBCCD7] mb-1">
                  {card.pairing.protocol.spraysFirst} →{' '}
                  {card.pairing.protocol.spraysSecond} ·{' '}
                  {card.pairing.protocol.waitTime}
                </p>
                <p className="text-lg sm:text-2xl font-semibold text-white">
                  Laad {card.base.name} &amp; {card.pairing.partner.name} direct
                  op het 3D-podium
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
  partnerLookup,
  onOpenBottleInLab,
  onOpenCombinationInLab,
  onNavigateTab,
}) => {
  const catalogBottles = useMemo(
    () => bottles.filter((b) => !b.isPartnerOnly),
    [bottles]
  );

  const featuredBottle = catalogBottles[0] || bottles[0];

  // Build 21 verified tiles from real catalog bottles (11 Row 1 + 10 Row 2)
  const { row1Tripled, row2Tripled } = useMemo(() => {
    const source = catalogBottles.length > 0 ? catalogBottles : bottles;
    const tiles: MarqueeTileData[] = Array.from({ length: 21 }, (_, idx) => {
      const bottle = source[idx % source.length];
      return {
        key: `tile-${idx}-${bottle.id}`,
        bottle,
        image: pickMoodImageForBottle(bottle, idx),
        tag: `${bottle.concentration} · ${bottle.temp}`,
      };
    });
    const r1 = tiles.slice(0, 11);
    const r2 = tiles.slice(11, 21);
    return {
      row1Tripled: [...r1, ...r1, ...r1],
      row2Tripled: [...r2, ...r2, ...r2],
    };
  }, [catalogBottles, bottles]);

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

  // Build 3 signature combinations directly from SCENTLAB catalog + layeringEngine
  const signatureCards: SignatureCardData[] = useMemo(() => {
    const candidates = catalogBottles.slice(0, 12);
    const chosen: SignatureCardData[] = [];
    const mediaPairs = [
      {
        primary: moodFreshImg,
        secondary: labelObsidianImg,
        hero: heroFlaconImg,
      },
      {
        primary: moodAmberImg,
        secondary: labelCrimsonImg,
        hero: BOUTIQUE_VAULT_IMG,
      },
      {
        primary: moodDarkOudImg,
        secondary: labelEmeraldImg,
        hero: moodWoodyImg,
      },
    ];

    for (let i = 0; i < candidates.length && chosen.length < 3; i++) {
      const base = candidates[i * 3] || candidates[i];
      if (!base) continue;
      if (chosen.some((c) => c.base.id === base.id)) continue;
      const tiers = computeFourTiers(base, bottles, partnerLookup, false);
      const preferred =
        tiers.find((t) => t.tier === 'BEST') ||
        tiers.find((t) => t.tier === 'BETER') ||
        tiers[0];
      if (!preferred) continue;

      const media = mediaPairs[chosen.length];
      chosen.push({
        indexLabel: `0${chosen.length + 1}`,
        category: `${preferred.tier} Layering Signature`,
        base,
        pairing: preferred,
        primaryImage: media.primary,
        secondaryImage: media.secondary,
        heroImage: media.hero,
      });
    }

    return chosen;
  }, [catalogBottles, bottles, partnerLookup]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const services: {
    num: string;
    title: string;
    description: string;
    targetTab: StudioTargetTab;
    actionLabel: string;
  }[] = [
    {
      num: '01',
      title: '3D Flacon Vitrine',
      description:
        'Interactieve Three.js flacons op een notenhouten podium met dynamische vloeistofhoogte, vintage labeltexturen, moodboard-licht en subtiele atelier-akoestiek.',
      targetTab: 'lab',
      actionLabel: 'Open Vitrine',
    },
    {
      num: '02',
      title: 'Layering Matrix',
      description:
        'Vier wetenschappelijk opgebouwde combinatieniveaus (GOED, BETER, BEST, GLOEDNIEUW) die Excel-matrixdata verbinden met actuele olfactorische chemie.',
      targetTab: 'matrix',
      actionLabel: 'Bekijk Matrix',
    },
    {
      num: '03',
      title: 'Concentratie & Radar',
      description:
        'Zes-assige geurnotenbalans, seizoensgebonden temperatuurheatmaps en vluchtigheidscurves van Eau de Cologne tot Extrait de Parfum.',
      targetTab: 'concentration',
      actionLabel: 'Bekijk Analyse',
    },
    {
      num: '04',
      title: 'Spray Protocol HUD',
      description:
        'Interactieve 3D-mannequin met selecteerbare hartslagpunten (nek, polsen, achter oren, borst) om de ideale verstuiving en projectie te berekenen.',
      targetTab: 'lab',
      actionLabel: 'Naar Protocol HUD',
    },
    {
      num: '05',
      title: 'AI Harmony & Journal',
      description:
        'Kwalitatieve Gemini-harmonierapporten gecombineerd met persoonlijke draagherinneringen, levensduurlogs en sensorische kleurenpaletten.',
      targetTab: 'tester',
      actionLabel: 'Open Combi Tester',
    },
  ];

  return (
    <div
      className="font-kanit bg-[#0C0C0C] text-[#D7E2EA]"
      style={{ overflowX: 'clip' }}
    >
      {/* 1. HERO SECTION */}
      <section
        className="min-h-[calc(100vh-61px)] flex flex-col justify-between relative"
        style={{ overflowX: 'clip' }}
      >
        <FadeIn delay={0} y={-20} as="header">
          <div className="flex items-center justify-between px-6 md:px-10 pt-6 md:pt-8">
            <button
              type="button"
              onClick={() => scrollToSection('showcase-about')}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm md:text-lg lg:text-[1.4rem] hover:opacity-70 transition-opacity duration-200 cursor-pointer"
            >
              Over
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('showcase-services')}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm md:text-lg lg:text-[1.4rem] hover:opacity-70 transition-opacity duration-200 cursor-pointer"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('showcase-projects')}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm md:text-lg lg:text-[1.4rem] hover:opacity-70 transition-opacity duration-200 cursor-pointer"
            >
              Signatuur
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('lab')}
              className="text-[#D7E2EA] font-medium uppercase tracking-wider text-sm md:text-lg lg:text-[1.4rem] hover:opacity-70 transition-opacity duration-200 cursor-pointer"
            >
              3D Lab
            </button>
          </div>
        </FadeIn>

        <div className="overflow-hidden w-full px-2 sm:px-4">
          <FadeIn delay={0.15} y={40}>
            <h1 className="hero-heading font-black uppercase tracking-tight leading-none whitespace-nowrap w-full text-center text-[14vw] sm:text-[15vw] md:text-[16vw] lg:text-[17.5vw] mt-6 sm:mt-4 md:-mt-5 select-none">
              SCENTLAB
            </h1>
          </FadeIn>
        </div>

        {/* Centered Magnetic Hero Flacon */}
        <div className="absolute left-1/2 -translate-x-1/2 z-10 w-[260px] sm:w-[340px] md:w-[410px] lg:w-[470px] top-1/2 -translate-y-1/2 sm:top-auto sm:translate-y-0 sm:bottom-0 pointer-events-auto">
          <FadeIn delay={0.6} y={30}>
            <Magnet
              padding={150}
              strength={3}
              activeTransition="transform 0.3s ease-out"
              inactiveTransition="transform 0.6s ease-in-out"
            >
              <button
                type="button"
                onClick={() =>
                  featuredBottle
                    ? onOpenBottleInLab(featuredBottle.id)
                    : onNavigateTab('lab')
                }
                title="Open uitgelichte flacon in het 3D Laboratorium"
                className="block w-full relative group cursor-pointer focus:outline-none"
              >
                <div className="relative rounded-t-3xl overflow-hidden">
                  <ResilientImg
                    src={heroFlaconImg}
                    alt="SCENTLAB Signature Flacon in 3D"
                    className="w-full h-auto object-cover mix-blend-lighten opacity-95 group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, transparent 45%, #0C0C0C 92%)',
                    }}
                  />
                </div>
              </button>
            </Magnet>
          </FadeIn>
        </div>

        {/* Hero Bottom Bar */}
        <div className="px-6 md:px-10 pb-7 sm:pb-8 md:pb-10 flex justify-between items-end relative z-20 gap-4">
          <FadeIn delay={0.35} y={20}>
            <p
              className="text-[#D7E2EA] font-light uppercase tracking-wide leading-snug max-w-[160px] sm:max-w-[220px] md:max-w-[260px]"
              style={{ fontSize: 'clamp(0.75rem, 1.4vw, 1.5rem)' }}
            >
              a 3d perfume studio crafted for layering, spatial scent &amp; rituals
            </p>
          </FadeIn>

          <FadeIn delay={0.5} y={20}>
            <ContactButton
              label="Open 3D Lab"
              onClick={() => onNavigateTab('lab')}
            />
          </FadeIn>
        </div>
      </section>

      {/* 2. SCROLL-DRIVEN OPPOSING MARQUEE SECTION */}
      <section
        ref={marqueeRef}
        className="bg-[#0C0C0C] pt-24 sm:pt-32 md:pt-40 pb-10 overflow-hidden"
      >
        <div className="flex flex-col gap-3">
          {/* Row 1 -> moves RIGHT */}
          <div
            className="flex gap-3 w-max"
            style={{
              transform: `translate3d(${marqueeOffset - 200}px, 0, 0)`,
              willChange: 'transform',
            }}
          >
            {row1Tripled.map((tile, idx) => (
              <button
                key={`r1-${idx}-${tile.key}`}
                type="button"
                onClick={() => onOpenBottleInLab(tile.bottle.id)}
                className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden relative group border border-white/10 bg-[#141414] text-left cursor-pointer"
              >
                <ResilientImg
                  src={tile.image}
                  alt={`${tile.bottle.house} ${tile.bottle.name}`}
                  lazy
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/55 border border-white/15 text-[#D7E2EA]">
                      {tile.tag}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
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
            ))}
          </div>

          {/* Row 2 -> moves LEFT */}
          <div
            className="flex gap-3 w-max"
            style={{
              transform: `translate3d(${-(marqueeOffset - 200)}px, 0, 0)`,
              willChange: 'transform',
            }}
          >
            {row2Tripled.map((tile, idx) => (
              <button
                key={`r2-${idx}-${tile.key}`}
                type="button"
                onClick={() => onOpenBottleInLab(tile.bottle.id)}
                className="w-[420px] h-[270px] shrink-0 rounded-2xl overflow-hidden relative group border border-white/10 bg-[#141414] text-left cursor-pointer"
              >
                <ResilientImg
                  src={tile.image}
                  alt={`${tile.bottle.house} ${tile.bottle.name}`}
                  lazy
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/55 border border-white/15 text-[#D7E2EA]">
                      {tile.tag}
                    </span>
                    <span
                      className="w-3 h-3 rounded-full border border-white/30"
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
            ))}
          </div>
        </div>
      </section>

      {/* 2B. EXPLORE THE COLLECTION — 4-COLUMN LAYERED FRAGRANCE SHOWCASE */}
      <section className="px-4 sm:px-8 pt-10 pb-6 bg-[#0C0C0C]">
        <div className="max-w-[1380px] mx-auto">
          <CollectionShowcaseSection
            bottles={bottles}
            onSelectBottle={onOpenBottleInLab}
          />
        </div>
      </section>

      {/* 3. ABOUT SECTION WITH CORNER ART & SCROLL-DRIVEN TEXT */}
      <section
        id="showcase-about"
        className="min-h-screen px-5 sm:px-8 md:px-10 py-20 relative flex flex-col items-center justify-center overflow-hidden"
      >
        {/* 4 Decorative Corner Olfactory Medallions */}
        <FadeIn
          delay={0.1}
          x={-80}
          y={0}
          duration={0.9}
          className="hidden sm:block absolute top-[4%] left-[1%] sm:left-[2%] md:left-[4%] w-[120px] sm:w-[160px] md:w-[210px] pointer-events-none"
        >
          <div className="rounded-2xl overflow-hidden border border-[#D7E2EA]/20 shadow-2xl -rotate-6 opacity-80">
            <ResilientImg
              src={labelParchmentImg}
              alt="Vintage Perkament Etiket"
              className="w-full aspect-square object-cover"
            />
          </div>
        </FadeIn>

        <FadeIn
          delay={0.25}
          x={-80}
          y={0}
          duration={0.9}
          className="hidden sm:block absolute bottom-[8%] left-[3%] sm:left-[6%] md:left-[10%] w-[100px] sm:w-[140px] md:w-[180px] pointer-events-none"
        >
          <div className="rounded-2xl overflow-hidden border border-[#D7E2EA]/20 shadow-2xl rotate-6 opacity-80">
            <ResilientImg
              src={labelObsidianImg}
              alt="Obsidian Etiket"
              className="w-full aspect-square object-cover"
            />
          </div>
        </FadeIn>

        <FadeIn
          delay={0.15}
          x={80}
          y={0}
          duration={0.9}
          className="hidden sm:block absolute top-[4%] right-[1%] sm:right-[2%] md:right-[4%] w-[120px] sm:w-[160px] md:w-[210px] pointer-events-none"
        >
          <div className="rounded-2xl overflow-hidden border border-[#D7E2EA]/20 shadow-2xl rotate-6 opacity-80">
            <ResilientImg
              src={labelCrimsonImg}
              alt="Crimson Reserve Etiket"
              className="w-full aspect-square object-cover"
            />
          </div>
        </FadeIn>

        <FadeIn
          delay={0.3}
          x={80}
          y={0}
          duration={0.9}
          className="hidden sm:block absolute bottom-[8%] right-[3%] sm:right-[6%] md:right-[10%] w-[130px] sm:w-[170px] md:w-[220px] pointer-events-none"
        >
          <div className="rounded-2xl overflow-hidden border border-[#D7E2EA]/20 shadow-2xl -rotate-6 opacity-80">
            <ResilientImg
              src={labelEmeraldImg}
              alt="Emerald Atelier Etiket"
              className="w-full aspect-square object-cover"
            />
          </div>
        </FadeIn>

        <div className="relative z-10 flex flex-col items-center gap-10 sm:gap-14 md:gap-16">
          <FadeIn delay={0} y={40}>
            <h2
              className="hero-heading font-black uppercase leading-none tracking-tight text-center"
              style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
            >
              About Studio
            </h2>
          </FadeIn>

          <AnimatedText
            text="With deep precision in olfactory architecture and 3D presentation, SCENTLAB bridges raw perfume chemistry, concentration layering, and sensory storytelling to help you craft signatures that stand out effortlessly."
            className="text-[#D7E2EA] font-medium text-center leading-relaxed max-w-[560px] text-[clamp(1rem,2vw,1.35rem)]"
          />
        </div>

        <div className="relative z-10 mt-16 sm:mt-20 md:mt-24">
          <ContactButton
            label="Start Discovery Quiz"
            onClick={() => onNavigateTab('quiz')}
          />
        </div>
      </section>

      {/* 4. SERVICES / CAPABILITIES SECTION (WHITE CONTRAST BAND) */}
      <section
        id="showcase-services"
        className="bg-white text-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] px-5 sm:px-8 md:px-10 py-20 sm:py-24 md:py-32"
      >
        <FadeIn delay={0} y={35}>
          <h2
            className="text-[#0C0C0C] font-black uppercase text-center leading-none tracking-tight mb-16 sm:mb-20 md:mb-28"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            Capabilities
          </h2>
        </FadeIn>

        <div className="max-w-5xl mx-auto">
          {services.map((service, i) => (
            <FadeIn key={service.num} delay={i * 0.1} y={24}>
              <button
                type="button"
                onClick={() => onNavigateTab(service.targetTab)}
                className="w-full text-left border-t border-[#0C0C0C]/15 py-8 sm:py-10 md:py-12 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 md:gap-14 group cursor-pointer hover:bg-black/[0.02] px-3 rounded-2xl transition-colors"
              >
                <span
                  className="font-black text-[#0C0C0C] leading-none shrink-0 sm:w-[190px] md:w-[240px]"
                  style={{ fontSize: 'clamp(3rem, 10vw, 140px)' }}
                >
                  {service.num}
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className="font-medium uppercase text-[#0C0C0C] tracking-tight"
                      style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.5rem)' }}
                    >
                      {service.title}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-[#0C0C0C]/20 text-[#0C0C0C]/80 group-hover:bg-[#0C0C0C] group-hover:text-white transition-colors shrink-0">
                      <span>{service.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-[#0C0C0C]/75 text-sm sm:text-base md:text-lg leading-relaxed max-w-xl mt-2">
                    {service.description}
                  </p>
                </div>
              </button>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* 5. SIGNATURES / STICKY STACKING PROJECTS SECTION */}
      <section
        id="showcase-projects"
        className="bg-[#0C0C0C] rounded-t-[40px] sm:rounded-t-[50px] md:rounded-t-[60px] -mt-10 sm:-mt-12 md:-mt-14 relative z-10 px-5 sm:px-8 md:px-10 py-20 sm:py-28 md:py-36"
      >
        <FadeIn delay={0} y={35}>
          <h2
            className="hero-heading font-black uppercase text-center leading-none tracking-tight mb-16 sm:mb-20 md:mb-28"
            style={{ fontSize: 'clamp(3rem, 12vw, 160px)' }}
          >
            Signatures
          </h2>
        </FadeIn>

        <div className="max-w-6xl mx-auto flex flex-col gap-12 sm:gap-16 pb-20">
          {signatureCards.map((card, index) => (
            <StickySignatureCard
              key={card.base.id}
              card={card}
              index={index}
              totalCards={signatureCards.length}
              onOpenCombinationInLab={onOpenCombinationInLab}
            />
          ))}
        </div>

        {/* Studio Closing CTA */}
        <div className="max-w-4xl mx-auto mt-10 pt-12 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-[#D7E2EA]/80">
            <Sparkles className="w-5 h-5 text-[#BBCCD7] shrink-0" />
            <p className="text-sm sm:text-base">
              Klaar om {catalogBottles.length} flacons en layering-combinaties in
              real-time 3D te verkennen?
            </p>
          </div>
          <ContactButton
            label="Naar 3D Laboratorium"
            onClick={() => onNavigateTab('lab')}
          />
        </div>
      </section>
    </div>
  );
};
