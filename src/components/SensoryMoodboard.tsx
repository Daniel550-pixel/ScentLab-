import React, { useEffect, useState } from 'react';
import { Palette, Check, Trash2 } from 'lucide-react';
import {
  Fragrance,
  SensoryMoodboardTag,
  SensoryTextureId,
} from '../types/fragrance';

interface SensoryMoodboardProps {
  bottle: Fragrance;
  onSaveSensoryTag: (bottleId: string, tag: SensoryMoodboardTag) => void;
  onClearSensoryTag?: (bottleId: string) => void;
}

const CURATED_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Bergamot Goud', hex: '#F59E0B' },
  { name: 'Zeemist', hex: '#38BDF8' },
  { name: 'Karmijn Oud', hex: '#E11D48' },
  { name: 'Vetiver Mos', hex: '#10B981' },
  { name: 'Fluweel Pruim', hex: '#9333EA' },
  { name: 'Gebrand Amber', hex: '#B45309' },
  { name: 'Ivoor Linnen', hex: '#F5EFE6' },
  { name: 'Obsidiaan Rook', hex: '#1E293B' },
  { name: 'Roos Zijde', hex: '#FB7185' },
  { name: 'Ceder Schors', hex: '#78350F' },
  { name: 'Nacht Saffier', hex: '#1D4ED8' },
  { name: 'Saffraan Gloed', hex: '#EA580C' },
];

const TEXTURE_OPTIONS: Array<{
  id: SensoryTextureId;
  label: string;
  english: string;
  description: string;
  patternCss: string;
}> = [
  {
    id: 'silk',
    label: 'Zijde',
    english: 'Silk',
    description: 'Vloeiende glans & luchtige zachtheid',
    patternCss:
      'repeating-linear-gradient(125deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.02) 8px, rgba(0,0,0,0.08) 16px)',
  },
  {
    id: 'wood',
    label: 'Hout',
    english: 'Wood',
    description: 'Warme notenhoutnerf & aardse rust',
    patternCss:
      'repeating-linear-gradient(92deg, rgba(35,18,8,0.42) 0px, rgba(212,163,89,0.09) 6px, rgba(20,10,5,0.34) 14px)',
  },
  {
    id: 'glass',
    label: 'Glas',
    english: 'Glass',
    description: 'Heldere breking & minerale scherpte',
    patternCss:
      'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 42%, rgba(255,255,255,0.2) 55%, transparent 100%)',
  },
  {
    id: 'velvet',
    label: 'Fluweel',
    english: 'Velvet',
    description: 'Diepe poederige matheid & warmte',
    patternCss:
      'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.14), rgba(0,0,0,0.35) 75%)',
  },
  {
    id: 'leather',
    label: 'Leer',
    english: 'Leather',
    description: 'Tactiele nerf & donkere structuur',
    patternCss:
      'repeating-radial-gradient(circle at 0 0, rgba(0,0,0,0.22) 0, rgba(255,255,255,0.06) 3px, rgba(0,0,0,0.2) 6px)',
  },
  {
    id: 'amber_resin',
    label: 'Amberhars',
    english: 'Resin',
    description: 'Stroperige diepte & warme gloed',
    patternCss:
      'radial-gradient(ellipse at 65% 40%, rgba(253,224,71,0.28), rgba(120,53,15,0.32) 70%)',
  },
];

function deriveDefaultColors(bottle: Fragrance): [string, string, string] {
  const c1 = bottle.tint || '#BBCCD7';
  if (bottle.temp === 'Fris') return [c1, '#38BDF8', '#D7E2EA'];
  if (bottle.temp === 'Donker') return [c1, '#78350F', '#1E293B'];
  if (bottle.temp === 'Warm') return [c1, '#EA580C', '#B45309'];
  return [c1, '#10B981', '#646973'];
}

export const SensoryMoodboard: React.FC<SensoryMoodboardProps> = ({
  bottle,
  onSaveSensoryTag,
  onClearSensoryTag,
}) => {
  const [colors, setColors] = useState<[string, string, string]>(() =>
    bottle.sensoryMetadata?.colors ?? deriveDefaultColors(bottle)
  );
  const [activeSlot, setActiveSlot] = useState<0 | 1 | 2>(0);
  const [texture, setTexture] = useState<SensoryTextureId>(
    bottle.sensoryMetadata?.texture ?? 'glass'
  );
  const [vibeLabel, setVibeLabel] = useState<string>(
    bottle.sensoryMetadata?.vibeLabel ?? ''
  );

  useEffect(() => {
    setColors(bottle.sensoryMetadata?.colors ?? deriveDefaultColors(bottle));
    setTexture(bottle.sensoryMetadata?.texture ?? 'glass');
    setVibeLabel(bottle.sensoryMetadata?.vibeLabel ?? '');
    setActiveSlot(0);
  }, [bottle.id, bottle.sensoryMetadata]);

  const activeTextureDef =
    TEXTURE_OPTIONS.find((t) => t.id === texture) ?? TEXTURE_OPTIONS[0];

  const handleSelectColorForSlot = (hex: string) => {
    setColors((prev) => {
      const next: [string, string, string] = [...prev] as [string, string, string];
      next[activeSlot] = hex;
      return next;
    });
  };

  const handleSave = () => {
    onSaveSensoryTag(bottle.id, {
      colors,
      texture,
      vibeLabel: vibeLabel.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const savedTag = bottle.sensoryMetadata;

  return (
    <section className="studio-panel rounded-3xl p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D7E2EA]/15">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/70">
            04. Zintuiglijke Paletbuilder ·{' '}
            {bottle.provenance === 'custom'
              ? 'Eigen Fles (localStorage)'
              : 'Visuele Metadatatag'}
          </div>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] flex items-center gap-2 mt-0.5">
            <Palette className="w-4 h-4 text-[#BBCCD7] shrink-0" />
            <span>SensoryMoodboard</span>
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {savedTag && onClearSensoryTag && (
            <button
              type="button"
              onClick={() => onClearSensoryTag(bottle.id)}
              aria-label="Opgeslagen vibe verwijderen"
              className="px-3 py-1.5 rounded-full text-[11px] font-mono bg-transparent hover:bg-rose-500/15 text-[#D7E2EA]/75 hover:text-rose-200 border border-[#D7E2EA]/25 transition flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Wis tag</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="studio-cta-pill px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {bottle.provenance === 'custom'
                ? 'Opslaan op eigen fles'
                : 'Visuele tag opslaan'}
            </span>
          </button>
        </div>
      </div>

      {/* Live Sensory Vibe Canvas Preview */}
      <div className="relative h-28 rounded-2xl overflow-hidden border border-[#D7E2EA]/20">
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(125deg, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{ backgroundImage: activeTextureDef.patternCss }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C]/90 via-[#0C0C0C]/35 to-transparent" />

        <div className="relative h-full p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#D7E2EA]">
            <span className="truncate">
              {bottle.house} {bottle.name}
            </span>
            <span className="shrink-0">
              Textuur: {activeTextureDef.label} ({activeTextureDef.english})
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="text-xs font-medium text-white">
              {vibeLabel.trim() ? vibeLabel.trim() : activeTextureDef.description}
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-[#D7E2EA]/90">
              {colors.map((hex, i) => (
                <span key={`${hex}-${i}`} className="inline-flex items-center gap-1">
                  <span
                    className="w-3 h-3 rounded-full border border-white/40 inline-block"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{hex}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Color Swatches Editor */}
      <div className="flex flex-col gap-2.5">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#BBCCD7]/75">
          1. Kies 3 kleurstaaltjes (klik vak &amp; kies kleur)
        </span>

        <div className="grid grid-cols-3 gap-2">
          {(['Top-toon', 'Hart-sfeer', 'Basis-ankering'] as const).map((slotName, idx) => {
            const slotIdx = idx as 0 | 1 | 2;
            const isSelectedSlot = activeSlot === slotIdx;
            return (
              <div
                key={slotName}
                className={`rounded-2xl p-2.5 border transition flex items-center justify-between gap-2 ${
                  isSelectedSlot
                    ? 'bg-white text-[#0C0C0C] border-white'
                    : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveSlot(slotIdx)}
                  className="flex items-center gap-2 min-w-0 text-left flex-1 cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full border shrink-0 ${
                      isSelectedSlot ? 'border-[#0C0C0C]/35' : 'border-white/35'
                    }`}
                    style={{ backgroundColor: colors[slotIdx] }}
                  />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold truncate">
                      {slotName}
                    </span>
                    <span
                      className={`block text-[10px] font-mono ${
                        isSelectedSlot ? 'text-[#0C0C0C]/70' : 'text-[#BBCCD7]/70'
                      }`}
                    >
                      {colors[slotIdx]}
                    </span>
                  </span>
                </button>

                <input
                  type="color"
                  aria-label={`Kleur kiezen voor ${slotName}`}
                  value={colors[slotIdx]}
                  onChange={(e) => {
                    setActiveSlot(slotIdx);
                    const nextHex = e.target.value.toUpperCase();
                    setColors((prev) => {
                      const next: [string, string, string] = [...prev] as [
                        string,
                        string,
                        string,
                      ];
                      next[slotIdx] = nextHex;
                      return next;
                    });
                  }}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0 shrink-0"
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CURATED_SWATCHES.map((swatch) => {
            const isUsedInActive =
              colors[activeSlot].toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => handleSelectColorForSlot(swatch.hex)}
                title={swatch.name}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isUsedInActive
                    ? 'bg-[#D7E2EA] text-[#0C0C0C] border-[#D7E2EA] font-semibold'
                    : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA]/80 hover:border-[#D7E2EA]/45'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1 Material Texture Selector */}
      <div className="flex flex-col gap-2 pt-2.5 border-t border-[#D7E2EA]/15">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#BBCCD7]/75">
          2. Kies 1 materiaaltectuur
        </span>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {TEXTURE_OPTIONS.map((item) => {
            const active = texture === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTexture(item.id)}
                className={`rounded-2xl p-2.5 border text-left transition flex items-center gap-2.5 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0C0C0C] border-white'
                    : 'bg-[#0C0C0C] border-[#D7E2EA]/18 text-[#D7E2EA]/80 hover:border-[#D7E2EA]/40'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-lg border border-black/20 shrink-0"
                  style={{
                    backgroundColor: colors[0],
                    backgroundImage: item.patternCss,
                  }}
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">
                    {item.label}
                  </span>
                  <span
                    className={`block text-[10px] font-mono ${
                      active ? 'text-[#0C0C0C]/65' : 'text-[#BBCCD7]/65'
                    }`}
                  >
                    {item.english}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional short vibe label & Saved Metadata Readout */}
      <div className="flex flex-col gap-2 pt-1">
        <input
          type="text"
          value={vibeLabel}
          onChange={(e) => setVibeLabel(e.target.value)}
          maxLength={64}
          placeholder="Kort vibe-label (bijv. Monoliet smoked glass & bergamot)..."
          className="w-full px-4 py-2 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20 text-xs text-[#D7E2EA] placeholder:text-[#BBCCD7]/40 focus:outline-none focus:border-[#D7E2EA]/60"
        />

        {savedTag ? (
          <div className="text-[11px] font-mono text-[#BBCCD7]/85 pt-2 border-t border-[#D7E2EA]/15 flex flex-wrap items-center justify-between gap-2">
            <span>
              Opgeslagen tag:{' '}
              {TEXTURE_OPTIONS.find((t) => t.id === savedTag.texture)?.label ??
                savedTag.texture}{' '}
              · {savedTag.colors.join(' · ')}
              {savedTag.vibeLabel ? ` · “${savedTag.vibeLabel}”` : ''}
            </span>
            <span className="text-[#D7E2EA]/60">
              {bottle.provenance === 'custom'
                ? 'Bewaard in eigen fles'
                : 'Bewaard in localStorage'}
            </span>
          </div>
        ) : (
          <div className="text-[11px] font-mono text-[#BBCCD7]/55">
            Nog geen opgeslagen visuele metadatatag voor {bottle.name}.
          </div>
        )}
      </div>
    </section>
  );
};
