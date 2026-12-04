import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CustomLabelStyle, Fragrance, TemperatureProfile } from '../types/fragrance';
import { VINTAGE_LABEL_PRESETS } from '../three/customLabelTextures';
import { deriveTintFromNotes } from '../utils/layeringEngine';

interface AddBottleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBottle: (bottle: Fragrance) => void;
}

const PRESET_NOTES = [
  'ananas',
  'bergamot',
  'kers',
  'berk',
  'kaneel',
  'kardemom',
  'vanille',
  'oud',
  'leer',
  'tabak',
  'amber',
  'eikenmos',
];

export const AddBottleModal: React.FC<AddBottleModalProps> = ({
  isOpen,
  onClose,
  onAddBottle,
}) => {
  const [house, setHouse] = useState('');
  const [name, setName] = useState('');
  const [segment, setSegment] = useState('Designer');
  const [concentration, setConcentration] = useState('EDP');
  const [heaviness, setHeaviness] = useState(6);
  const [temp, setTemp] = useState<Exclude<TemperatureProfile, 'Niet opgegeven'>>('Warm');
  const [notesInput, setNotesInput] = useState('');
  const [season, setSeason] = useState('Herfst / Winter');
  const [owned, setOwned] = useState(true);
  const [customLabelStyle, setCustomLabelStyle] =
    useState<CustomLabelStyle>('vintage_parchment');

  if (!isOpen) return null;

  const appendNote = (tag: string) => {
    const cur = notesInput.trim();
    if (!cur) {
      setNotesInput(tag);
    } else if (!cur.toLowerCase().includes(tag)) {
      setNotesInput(`${cur.replace(/,\s*$/, '')}, ${tag}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!house.trim() || !name.trim()) return;

    const concWeights: Record<string, number> = {
      EDC: 1,
      EDT: 1,
      EDP: 2,
      Parfum: 3,
      Elixir: 4,
      Extrait: 4,
    };

    const parsedNotes = notesInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const cw = concWeights[concentration] ?? 2;
    const newBottle: Fragrance = {
      id: `custom-${Date.now()}`,
      house: house.trim(),
      name: name.trim(),
      segment,
      concentration,
      concWeight: cw,
      heaviness,
      temp,
      liquidFill: Math.min(0.92, Math.max(0.55, 0.64 + cw * 0.05)),
      tint: deriveTintFromNotes(parsedNotes, temp, concentration),
      notes: parsedNotes,
      season: season.trim() || 'Allround',
      owned,
      provenance: 'custom',
      sourceDataMissing: parsedNotes.length === 0,
      customLabelStyle,
    };

    onAddBottle(newBottle);
    setHouse('');
    setName('');
    setNotesInput('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0C0C]/85 backdrop-blur-md p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-surface-elevated rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-4 border-b border-[#D7E2EA]/16">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75">
              Collectie Uitbreiden
            </div>
            <h3 className="hero-heading text-2xl font-black uppercase tracking-tight mt-0.5">
              Nieuwe Fles
            </h3>
            <p className="text-xs text-[#646973] mt-0.5">
              Direct in de vitrine, 3D-inspector en layering-matrix.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluiten"
            className="p-2 rounded-full bg-[#0C0C0C] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] text-[#BBCCD7] border border-[#D7E2EA]/25 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
                Parfumhuis *
              </label>
              <input
                type="text"
                required
                value={house}
                onChange={(e) => setHouse(e.target.value)}
                placeholder="bijv. Byredo, Lattafa, Dior"
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] placeholder-[#646973] outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
                Parfumnaam *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="bijv. Mojave Ghost, Khamrah"
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] placeholder-[#646973] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">Segment</label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] outline-none"
              >
                <option value="Designer">Designer</option>
                <option value="Niche">Niche</option>
                <option value="Kleine Niche">Kleine Niche</option>
                <option value="Arabisch / Dupe">Arabisch / Dupe</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
                Concentratie
              </label>
              <select
                value={concentration}
                onChange={(e) => setConcentration(e.target.value)}
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] outline-none"
              >
                <option value="EDC">Eau de Cologne (EDC)</option>
                <option value="EDT">Eau de Toilette (EDT)</option>
                <option value="EDP">Eau de Parfum (EDP)</option>
                <option value="Parfum">Parfum</option>
                <option value="Elixir">Elixir</option>
                <option value="Extrait">Extrait de Parfum</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1 tabular-nums">
                Zwaarte (1–10): <span className="text-[#D7E2EA] font-semibold">{heaviness}</span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={heaviness}
                onChange={(e) => setHeaviness(Number(e.target.value))}
                className="w-full accent-[#BBCCD7] mt-1.5"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
                Sfeer / temperatuur
              </label>
              <select
                value={temp}
                onChange={(e) =>
                  setTemp(e.target.value as Exclude<TemperatureProfile, 'Niet opgegeven'>)
                }
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] outline-none"
              >
                <option value="Fris">Fris</option>
                <option value="Gebalanceerd">Gebalanceerd</option>
                <option value="Warm">Warm</option>
                <option value="Donker">Donker</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
              Geurnoten (kommagescheiden — laat leeg indien onbekend)
            </label>
            <input
              type="text"
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="bijv. bergamot, kardemom, vanille, leer"
              className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] placeholder-[#646973] outline-none"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {PRESET_NOTES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => appendNote(tag)}
                  className="px-2.5 py-1 rounded-full bg-[#0C0C0C] hover:bg-white hover:text-[#0C0C0C] border border-[#D7E2EA]/20 text-[11px] text-[#BBCCD7] transition"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1">
                Seizoen / moment
              </label>
              <input
                type="text"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2 text-[#D7E2EA] outline-none"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={owned}
                onChange={(e) => setOwned(e.target.checked)}
                className="accent-[#BBCCD7] w-4 h-4"
              />
              <span className="text-[#D7E2EA]/90">Direct in mijn collectie zetten</span>
            </label>
          </div>

          <div>
            <label className="block font-mono text-[11px] text-[#BBCCD7] mb-1.5">
              Vintage Merklabeleditie (3D-flestextuur)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {VINTAGE_LABEL_PRESETS.map((preset) => {
                const selected = customLabelStyle === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setCustomLabelStyle(preset.key)}
                    className={`group rounded-2xl p-1.5 border text-left transition flex flex-col gap-1.5 ${
                      selected
                        ? 'bg-white border-white text-[#0C0C0C]'
                        : 'bg-[#0C0C0C] border-[#D7E2EA]/20 text-[#D7E2EA] hover:border-[#D7E2EA]/50'
                    }`}
                  >
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/60">
                      <img
                        src={preset.imagePath}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center pointer-events-none">
                        <span
                          className="text-[7px] font-serif font-bold uppercase tracking-wider truncate max-w-full"
                          style={{ color: preset.inkHouse }}
                        >
                          {(house || 'ATELIER').toUpperCase()}
                        </span>
                        <span
                          className="text-[9px] font-serif font-bold leading-tight line-clamp-2"
                          style={{ color: preset.inkTitle }}
                        >
                          {name || 'Signature'}
                        </span>
                      </div>
                    </div>
                    <div className="px-0.5">
                      <div className="text-[10px] font-semibold truncate">{preset.label}</div>
                      <div
                        className={`text-[9px] truncate ${
                          selected ? 'text-[#0C0C0C]/65' : 'text-[#646973]'
                        }`}
                      >
                        {preset.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D7E2EA]/16">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 border border-[#D7E2EA]/25 text-[#BBCCD7] transition"
            >
              Annuleren
            </button>
            <button
              type="submit"
              className="studio-cta-pill px-5 py-2 rounded-full font-semibold uppercase tracking-wider transition"
            >
              Toevoegen en laden
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
