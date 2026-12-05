import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Layers, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Fragrance, SkinChemistryProfile } from '../types/fragrance';
import {
  NICHE_STYLE_TARGETS,
  NicheTargetHouseId,
  evaluateStyleTargetRecipe,
} from '../data/olfactoryEngineering';
import { UnifiedCausticStage3D } from './UnifiedCausticStage3D';

interface StyleTargetsViewProps {
  bottles: Fragrance[];
  skinProfile: SkinChemistryProfile;
  onApplyStyleRecipe: (params: {
    baseId: string;
    topId: string;
    baseSprays: number;
    topSprays: number;
    targetLabel: string;
  }) => void;
  onOpenBottleInLab: (bottleId: string) => void;
}

export const StyleTargetsView: React.FC<StyleTargetsViewProps> = ({
  bottles,
  skinProfile,
  onApplyStyleRecipe,
  onOpenBottleInLab,
}) => {
  const [selectedTargetId, setSelectedTargetId] =
    useState<NicheTargetHouseId>('maison-crivelli');
  const [preferOwnedOnly, setPreferOwnedOnly] = useState(false);

  const evaluatedTargets = useMemo(
    () =>
      NICHE_STYLE_TARGETS.map((spec) =>
        evaluateStyleTargetRecipe(spec, bottles, skinProfile, preferOwnedOnly)
      ).filter((x): x is NonNullable<typeof x> => x !== null),
    [bottles, skinProfile, preferOwnedOnly]
  );

  const activeTarget =
    evaluatedTargets.find((t) => t.spec.id === selectedTargetId) || evaluatedTargets[0];

  if (!activeTarget) return null;

  return (
    <section className="max-w-[1600px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#D4AF37]">
            Niche Style Target Engine · Base-Heavy + Top-Lift Recepten
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white mt-1">
            Niche Stijlsimulatie
          </h1>
          <p className="text-sm text-[#9FB2C9] mt-1.5 max-w-2xl">
            Simuleer iconische niche-huizen via precieze sprayverhoudingen en structureel contrast—strikt volgens jouw huidchemie en met zero-syrup beperkingen waar vereist.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl optical-well gap-1">
          <button
            type="button"
            onClick={() => setPreferOwnedOnly(false)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
              !preferOwnedOnly
                ? 'bg-white text-[#080C16] font-semibold'
                : 'text-[#CFD8E3]/75 hover:text-white'
            }`}
          >
            Volledige Catalogus
          </button>
          <button
            type="button"
            onClick={() => setPreferOwnedOnly(true)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
              preferOwnedOnly
                ? 'bg-[#D4AF37] text-[#080C16] font-semibold'
                : 'text-[#CFD8E3]/75 hover:text-white'
            }`}
          >
            Alleen Eigen Flessen
          </button>
        </div>
      </div>

      {/* Target House Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {evaluatedTargets.map((item) => {
          const isSelected = item.spec.id === activeTarget.spec.id;
          return (
            <button
              key={item.spec.id}
              type="button"
              onClick={() => setSelectedTargetId(item.spec.id)}
              className={`text-left rounded-2xl p-4 transition cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'optical-instrument ring-1 ring-[#D4AF37]/70'
                  : 'optical-well opacity-80 hover:opacity-100 hover:border-white/25'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-mono font-semibold uppercase tracking-wider"
                    style={{ color: item.spec.accentColor }}
                  >
                    {item.spec.houseName}
                  </span>
                  <span className="text-xs font-mono text-white tabular-nums">
                    {item.dnaMatchPct}%
                  </span>
                </div>
                <p className="text-xs text-[#CFD8E3]/80 mt-1.5 leading-snug">
                  {item.spec.referenceFragrances}
                </p>
              </div>
              <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-[#9FB2C9] flex items-center justify-between">
                <span>
                  {item.spec.baseSprays}B × {item.spec.topSprays}T
                </span>
                <span className="text-[#BAE6FD] tabular-nums">
                  Huid {item.skinCompatPct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Target Split Workspace: Left = 3D Preview Stage, Right = Recipe & Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Center-Left 3D Stage */}
        <div className="xl:col-span-6 optical-instrument rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <span
                className="text-[11px] font-mono uppercase tracking-[0.2em]"
                style={{ color: activeTarget.spec.accentColor }}
              >
                {activeTarget.spec.houseName} · 3D Recept-Weergave
              </span>
              <h2 className="text-lg font-semibold text-white mt-0.5">
                {activeTarget.baseBottle.name} × {activeTarget.topBottle.name}
              </h2>
            </div>
            <div className="text-xs font-mono text-[#9FB2C9] tabular-nums">
              {activeTarget.spec.baseSprays}× Base · {activeTarget.spec.topSprays}× Top-Lift
            </div>
          </div>

          <div className="optical-well rounded-xl overflow-hidden">
            <UnifiedCausticStage3D
              mode="dual"
              bottle={activeTarget.baseBottle}
              partnerBottle={activeTarget.topBottle}
              monumentalText={activeTarget.spec.houseName.split(' ')[0].toUpperCase()}
              showMonumentalText={true}
              enableOrbit={true}
              enableZoom={false}
              lightingWarmth={0.55}
              backdropColorHex="#080C16"
              onBottleClick={onOpenBottleInLab}
              className="h-[300px] sm:h-[320px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="optical-well rounded-xl px-3.5 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase text-[#F4D97C]">
                  Base Anchor · {activeTarget.spec.baseSprays}× · {activeTarget.baseBottle.concentration}
                </div>
                <div className="text-xs font-medium text-white truncate mt-0.5">
                  {activeTarget.baseBottle.house} {activeTarget.baseBottle.name}
                </div>
                <div className="text-[11px] text-[#9FB2C9] truncate">
                  {activeTarget.baseBottle.notes.slice(0, 3).join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBottleInLab(activeTarget.baseBottle.id)}
                className="text-[11px] font-mono text-[#BAE6FD] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                3D Lab →
              </button>
            </div>

            <div className="optical-well rounded-xl px-3.5 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase text-[#BAE6FD]">
                  Top-Lift · {activeTarget.spec.topSprays}× · {activeTarget.topBottle.concentration}
                </div>
                <div className="text-xs font-medium text-white truncate mt-0.5">
                  {activeTarget.topBottle.house} {activeTarget.topBottle.name}
                </div>
                <div className="text-[11px] text-[#9FB2C9] truncate">
                  {activeTarget.topBottle.notes.slice(0, 3).join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenBottleInLab(activeTarget.topBottle.id)}
                className="text-[11px] font-mono text-[#BAE6FD] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                3D Lab →
              </button>
            </div>
          </div>
        </div>

        {/* Right Telemetry & Execution Spec */}
        <div className="xl:col-span-6 optical-instrument rounded-2xl p-6 flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#D4AF37]">
                {activeTarget.spec.targetLineLabel}
              </span>
              {activeTarget.spec.syrupFreeConstraint && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Syrup-Free Contrast Regel</span>
                </span>
              )}
            </div>
            <h3 className="text-xl font-semibold text-white mt-1.5">
              {activeTarget.spec.houseName} Architectuur
            </h3>
            <p className="text-sm text-[#CFD8E3]/85 mt-2 leading-relaxed">
              {activeTarget.spec.architecturalSignature}
            </p>
          </div>

          {/* 3-Column Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="optical-well rounded-xl p-3.5">
              <div className="text-[11px] font-mono uppercase text-[#9FB2C9]">DNA Match</div>
              <div className="text-xl font-mono font-semibold text-white tabular-nums mt-0.5">
                {activeTarget.dnaMatchPct}%
              </div>
            </div>
            <div className="optical-well rounded-xl p-3.5">
              <div className="text-[11px] font-mono uppercase text-[#9FB2C9]">Huidchemie</div>
              <div className="text-xl font-mono font-semibold text-[#BAE6FD] tabular-nums mt-0.5">
                {activeTarget.skinCompatPct}%
              </div>
            </div>
            <div className="optical-well rounded-xl p-3.5">
              <div className="text-[11px] font-mono uppercase text-[#9FB2C9]">Totaal Sprays</div>
              <div className="text-xl font-mono font-semibold text-[#F4D97C] tabular-nums mt-0.5">
                {activeTarget.totalSprays}×
              </div>
            </div>
          </div>

          {/* Exact Spray & Placement Protocol */}
          <div className="optical-well rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-white">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Exact Sprayprotocol</span>
            </div>
            <p className="text-sm text-white font-medium">
              {activeTarget.spec.placementRecipe}
            </p>
            <div className="text-xs text-[#CFD8E3]/80 leading-relaxed space-y-1.5 border-t border-white/10 pt-2.5">
              <p>
                <strong className="text-[#F4D97C]">Verwacht resultaat:</strong>{' '}
                {activeTarget.spec.expectedCharacter}
              </p>
              <p>
                <strong className="text-[#BAE6FD]">Contrast-rationale:</strong>{' '}
                {activeTarget.spec.contrastRuleNote}
              </p>
            </div>
          </div>

          {/* Bench Status + 1-Click Load CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-[#9FB2C9]">
              {activeTarget.baseBottle.owned && activeTarget.topBottle.owned ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Beide flessen staan actief in jouw eigen collectie.</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>
                    {activeTarget.baseBottle.owned || activeTarget.topBottle.owned
                      ? '1 fles in bezit · 1 catalogus-aanvulling'
                      : 'Volledig recept uit het ScentLab-archief'}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onApplyStyleRecipe({
                  baseId: activeTarget.baseBottle.id,
                  topId: activeTarget.topBottle.id,
                  baseSprays: activeTarget.spec.baseSprays,
                  topSprays: activeTarget.spec.topSprays,
                  targetLabel: activeTarget.spec.houseName,
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-white text-[#080C16] hover:bg-[#D7E2EA] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Laad Recept in 3D Layering</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
