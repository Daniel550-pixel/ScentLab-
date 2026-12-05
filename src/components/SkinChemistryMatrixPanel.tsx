import React, { useMemo } from 'react';
import { Activity, Droplets, RotateCcw } from 'lucide-react';
import { DnaFamilyKey, Fragrance, SkinChemistryProfile, SkinType } from '../types/fragrance';
import {
  DEFAULT_SKIN_CHEMISTRY_PROFILE,
  DNA_FAMILY_LABELS,
  computeSkinChemistryCompatibility,
} from '../data/olfactoryEngineering';

interface SkinChemistryMatrixPanelProps {
  profile: SkinChemistryProfile;
  baseBottle: Fragrance;
  topBottle: Fragrance;
  onUpdateProfile: (next: SkinChemistryProfile) => void;
}

const FAMILY_ORDER: DnaFamilyKey[] = [
  'green_fig_herbal',
  'citrus_ginger_tea',
  'amber_vanilla_gourmand',
  'woody_leather_oud',
  'aquatic_edt',
];

export const SkinChemistryMatrixPanel: React.FC<SkinChemistryMatrixPanelProps> = ({
  profile,
  baseBottle,
  topBottle,
  onUpdateProfile,
}) => {
  const compat = useMemo(
    () => computeSkinChemistryCompatibility(baseBottle, topBottle, profile),
    [baseBottle, topBottle, profile]
  );

  const handleSkinType = (skinType: SkinType) => {
    onUpdateProfile({
      ...profile,
      skinType,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleHydration = (hydrationScore: number) => {
    onUpdateProfile({
      ...profile,
      hydrationScore,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleFamilyChange = (key: DnaFamilyKey, value: number) => {
    onUpdateProfile({
      ...profile,
      familyRetention: {
        ...profile.familyRetention,
        [key]: value,
      },
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BAE6FD] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            <span>Skin-Chemistry Calibration Matrix</span>
          </span>
          <h3 className="text-lg font-semibold text-white mt-1">
            Persoonlijke Huidchemie &amp; Familie-Projectie
          </h3>
          <p className="text-xs text-[#9FB2C9] mt-1 max-w-2xl">
            Kalibreer hoe jouw huid per geurfamilie presteert (bijv. bovengemiddelde houdbaarheid op groene vijg zoals Paradise Garden &amp; Coach Green vs. kortere EDT-verdamping).
          </p>
        </div>

        <button
          type="button"
          onClick={() => onUpdateProfile({ ...DEFAULT_SKIN_CHEMISTRY_PROFILE })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg optical-well text-xs font-mono text-[#CFD8E3] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Herstel Kalibratie</span>
        </button>
      </div>

      {/* Live Pair Compatibility Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="optical-well rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase text-[#9FB2C9]">
            Huid-Compatibiliteit (Actieve Combi)
          </div>
          <div className="text-2xl font-mono font-semibold text-[#BAE6FD] tabular-nums mt-1">
            {compat.compatibilityPct}%
          </div>
          <p className="text-[11px] text-[#9FB2C9] mt-1">
            Base {compat.baseRetentionScore}/10 · Lift {compat.topRetentionScore}/10
          </p>
        </div>

        <div className="optical-well rounded-xl p-4">
          <div className="text-[11px] font-mono uppercase text-[#9FB2C9]">
            Geschatte Draagtijd Op Huid
          </div>
          <div className="text-2xl font-mono font-semibold text-[#F4D97C] tabular-nums mt-1">
            {compat.expectedTotalHours}u
          </div>
          <p className="text-[11px] text-[#9FB2C9] mt-1">
            {compat.boostDeltaPct >= 0
              ? `+${compat.boostDeltaPct}% t.o.v. standaardgemiddelde`
              : `${compat.boostDeltaPct}% t.o.v. standaardgemiddelde`}
          </p>
        </div>

        <div className="optical-well rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#9FB2C9]">
            <span className="inline-flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-[#BAE6FD]" />
              Huidtype &amp; Hydratatie
            </span>
            <span className="text-white tabular-nums">{profile.hydrationScore}/10</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 mt-2">
            {(
              [
                { id: 'dry', label: 'Droog' },
                { id: 'balanced', label: 'Normaal' },
                { id: 'oily', label: 'Vettig' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSkinType(opt.id)}
                className={`py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                  profile.skinType === opt.id
                    ? 'bg-white text-[#080C16] font-semibold'
                    : 'bg-white/5 text-[#CFD8E3]/80 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={profile.hydrationScore}
            onChange={(e) => handleHydration(Number(e.target.value))}
            aria-label="Huidhydratatie score"
            className="optical-range w-full mt-2.5"
          />
        </div>
      </div>

      {/* 5 Olfactory Family Calibration Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {FAMILY_ORDER.map((key) => {
          const meta = DNA_FAMILY_LABELS[key];
          const score = profile.familyRetention[key];
          const isActivePairFamily = compat.baseFamily === key || compat.topFamily === key;
          return (
            <div
              key={key}
              className={`optical-well rounded-xl p-4 flex flex-col gap-2 ${
                isActivePairFamily ? 'ring-1 ring-[#D4AF37]/55' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-white">{meta.label}</div>
                  <div className="text-[11px] font-mono text-[#9FB2C9] mt-0.5">
                    {meta.benchmark}
                  </div>
                </div>
                <span className="text-sm font-mono font-semibold text-[#F4D97C] tabular-nums shrink-0">
                  {score}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={score}
                onChange={(e) => handleFamilyChange(key, Number(e.target.value))}
                aria-label={`${meta.label} projectie`}
                className="optical-range w-full"
              />
              <p className="text-[11px] text-[#CFD8E3]/75">{meta.description}</p>
            </div>
          );
        })}
      </div>

      {/* Calibration Notes & Live Diagnostic */}
      <div className="optical-well rounded-xl p-4 flex flex-col gap-2">
        <label
          htmlFor="skin-chemistry-notes"
          className="text-[11px] font-mono uppercase tracking-wider text-[#9FB2C9]"
        >
          Persoonlijke Huidchemie Lognotities
        </label>
        <textarea
          id="skin-chemistry-notes"
          rows={2}
          value={profile.calibrationNotes}
          onChange={(e) =>
            onUpdateProfile({
              ...profile,
              calibrationNotes: e.target.value,
              updatedAt: new Date().toISOString().slice(0, 10),
            })
          }
          className="w-full rounded-lg bg-[#080C16] border border-white/12 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
        />
        <p className="text-xs text-[#BAE6FD]/90 pt-1">{compat.insight}</p>
      </div>
    </div>
  );
};
