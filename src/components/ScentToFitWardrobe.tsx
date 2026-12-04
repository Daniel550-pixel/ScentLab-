import React, { useMemo } from 'react';
import { Shirt } from 'lucide-react';
import { Fragrance } from '../types/fragrance';
import { AmbientEnvironmentKey } from '../data/middleEastLayeringSystem';
import { computeScentToFitWardrobe } from '../data/olfactoryEngineering';

interface ScentToFitWardrobeProps {
  baseBottle: Fragrance;
  topBottle: Fragrance;
  baseSprays: number;
  topSprays: number;
  ambientTempC: number;
  environment: AmbientEnvironmentKey;
}

export const ScentToFitWardrobe: React.FC<ScentToFitWardrobeProps> = ({
  baseBottle,
  topBottle,
  baseSprays,
  topSprays,
  ambientTempC,
  environment,
}) => {
  const wardrobe = useMemo(
    () =>
      computeScentToFitWardrobe(
        baseBottle,
        topBottle,
        baseSprays,
        topSprays,
        ambientTempC,
        environment
      ),
    [baseBottle, topBottle, baseSprays, topSprays, ambientTempC, environment]
  );

  return (
    <div className="flex flex-col gap-5 h-full justify-between">
      <div>
        <div className="pb-4 border-b border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#bae6fd] flex items-center gap-1.5">
            <Shirt className="w-3.5 h-3.5" />
            <span>04. Scent-to-Fit Wardrobe & Color Harmony</span>
          </span>
          <h3 className="text-lg font-medium uppercase tracking-wider text-white mt-1">
            {wardrobe.aestheticTitle}
          </h3>
          <p className="text-xs text-[#cfd8e3]/80 mt-1.5 leading-relaxed">
            {wardrobe.outfitRationale}
          </p>
        </div>

        {/* 3-Tone Outfit Color Palette */}
        <div className="mt-5">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#cfd8e3]/65 mb-3">
            Afgestemd Kledingpalet ({baseSprays}:{topSprays} · {ambientTempC}°C)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {wardrobe.swatches.map((sw) => (
              <div
                key={sw.name}
                className="optical-well rounded-2xl p-3.5 flex flex-col gap-2.5"
              >
                <div
                  className="h-14 w-full rounded-xl border border-white/15 shadow-inner"
                  style={{ backgroundColor: sw.hex }}
                />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{sw.name}</span>
                    <span className="text-[10px] font-mono text-[#cfd8e3]/55">
                      {sw.hex}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#cfd8e3]/75 mt-0.5">
                    {sw.garmentRole}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fabric Weight & Silhouette Specification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="optical-well rounded-2xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#f4d97c]/85 mb-1">
            Stofgewicht & Textiel-Retentie
          </div>
          <div className="text-xs font-medium text-white leading-relaxed">
            {wardrobe.fabricWeightSpec}
          </div>
        </div>
        <div className="optical-well rounded-2xl p-4">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#bae6fd]/85 mb-1">
            Silhouet & Afwerking
          </div>
          <div className="text-xs font-medium text-white leading-relaxed">
            {wardrobe.silhouetteStyle}
          </div>
        </div>
      </div>

      {/* Material Taxonomy Strip */}
      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#cfd8e3]/75">
        <span>Stoffen: {wardrobe.materialTags.join(' · ')}</span>
        <span className="text-[#cfd8e3]/55">
          {baseBottle.name} × {topBottle.name}
        </span>
      </div>
    </div>
  );
};
