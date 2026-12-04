import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Loader2, Sparkles, Eye } from 'lucide-react';
import {
  Fragrance,
  LayeringTierResult,
  MoodboardBackdropKey,
  MoodboardImpression,
} from '../types/fragrance';
import { analyzeOlfactoryAxes, combineOlfactoryAxes } from '../utils/layeringEngine';
import { buildLocalMoodboard, MOODBOARD_BACKDROPS } from '../utils/moodboardMapper';
import { OlfactoryRadarChart } from './OlfactoryRadarChart';

interface MoodboardPanelProps {
  bottle: Fragrance;
  activePairing: LayeringTierResult | null;
  activeBackdropKey: MoodboardBackdropKey;
  onBackdropChange: (key: MoodboardBackdropKey) => void;
  showBackdropIn3D: boolean;
  onToggleBackdropIn3D: () => void;
}

export const MoodboardPanel: React.FC<MoodboardPanelProps> = ({
  bottle,
  activePairing,
  activeBackdropKey,
  onBackdropChange,
  showBackdropIn3D,
  onToggleBackdropIn3D,
}) => {
  const partner = activePairing?.partner ?? null;
  const [moodboard, setMoodboard] = useState<MoodboardImpression>(() =>
    buildLocalMoodboard(bottle, partner)
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const local = buildLocalMoodboard(bottle, partner);
    setMoodboard(local);
    onBackdropChange(local.backdropKey);
    setErrorMsg(null);
    setImgFailed(false);
  }, [bottle.id, partner?.id]);

  useEffect(() => {
    setImgFailed(false);
  }, [activeBackdropKey]);

  const activeAsset = MOODBOARD_BACKDROPS[activeBackdropKey];

  const handleGenerateAiMoodboard = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const olfactoryAxes = partner
        ? combineOlfactoryAxes(bottle, partner)
        : analyzeOlfactoryAxes(bottle);

      const res = await fetch('/api/generate-moodboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base: bottle,
          partner,
          olfactoryAxes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'AI-moodboard kon niet worden gegenereerd.');
        return;
      }
      setMoodboard(data);
      if (data.backdropKey && MOODBOARD_BACKDROPS[data.backdropKey as MoodboardBackdropKey]) {
        onBackdropChange(data.backdropKey as MoodboardBackdropKey);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? `Netwerkfout bij AI-moodboard: ${err.message}`
          : 'Verbinding met AI-server mislukt.'
      );
    } finally {
      setLoading(false);
    }
  };

  const backdropKeys: MoodboardBackdropKey[] = [
    'fresh_citrus',
    'warm_amber',
    'dark_oud_leather',
    'woody_green',
  ];

  return (
    <section className="studio-panel rounded-3xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#D7E2EA]/15 flex flex-wrap items-center justify-between gap-2 bg-[#0C0C0C]/70">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/70">
            03. Geur-Moodboard ·{' '}
            {moodboard.source === 'ai'
              ? `AI-sfeerimpressie (${moodboard.model || 'Gemini'})`
              : 'Lokale sfeermapping'}
          </div>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] truncate">
            {moodboard.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleBackdropIn3D}
            className={`px-3 py-1.5 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              showBackdropIn3D
                ? 'bg-[#D7E2EA] text-[#0C0C0C] border-[#D7E2EA] font-semibold'
                : 'bg-transparent border-[#D7E2EA]/35 text-[#D7E2EA] hover:bg-[#D7E2EA]/10'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showBackdropIn3D ? 'In 3D Vitrine: Aan' : 'Toon in 3D Vitrine'}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateAiMoodboard}
            disabled={loading}
            className="studio-cta-pill px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider disabled:opacity-60 transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Genereren...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Genereer AI-sfeer</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 16:9 Atmospheric Backdrop */}
      <div className="relative aspect-video w-full bg-[#0C0C0C] overflow-hidden">
        {!imgFailed ? (
          <img
            src={activeAsset.imagePath}
            alt={`Sfeerimpressie voor ${bottle.house} ${bottle.name}: ${activeAsset.label}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
            style={{ background: activeAsset.fallbackGradient }}
          >
            <ImageIcon className="w-7 h-7 text-[#BBCCD7]/70 mb-2" />
            <div className="text-xs font-mono text-[#D7E2EA]">{activeAsset.label}</div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/45 to-transparent" />

        <div className="absolute bottom-3.5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-lg">
            <div className="text-[11px] font-mono text-[#BBCCD7]">
              {activeAsset.label} · {moodboard.lightingMood}
            </div>
            <p className="text-xs sm:text-sm text-[#D7E2EA] mt-1 leading-relaxed">
              {moodboard.atmosphereSummary}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 bg-[#0C0C0C]/90 border border-[#D7E2EA]/25 px-3 py-1.5 rounded-full">
            {moodboard.colorPalette.map((hex, i) => (
              <div key={`${hex}-${i}`} className="flex items-center gap-1">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white/30 inline-block"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
                <span className="text-[10px] font-mono text-[#D7E2EA]/85 hidden sm:inline">
                  {hex}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tactile Metadata & Backdrop Selector */}
      <div className="p-5 flex flex-col gap-4 bg-[#101010]">
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#BBCCD7]/65">
              Texturen &amp; materialen
            </div>
            <div className="text-[#D7E2EA] mt-1">
              {moodboard.materialTextures.join(' · ')}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#BBCCD7]/65">
              Moment &amp; setting
            </div>
            <div className="text-[#D7E2EA] mt-1">{moodboard.occasionAndTime}</div>
          </div>
        </div>

        <OlfactoryRadarChart bottle={bottle} partner={partner} />

        <div className="pt-3 border-t border-[#D7E2EA]/15 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#BBCCD7]/65">{moodboard.provenanceNote}</span>

          <div className="flex flex-wrap gap-1.5">
            {backdropKeys.map((k) => {
              const item = MOODBOARD_BACKDROPS[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => onBackdropChange(k)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap cursor-pointer border ${
                    activeBackdropKey === k
                      ? 'bg-[#D7E2EA] text-[#0C0C0C] border-[#D7E2EA] font-semibold'
                      : 'bg-[#0C0C0C] text-[#D7E2EA]/75 hover:text-[#D7E2EA] border-[#D7E2EA]/20'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
