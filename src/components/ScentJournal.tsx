import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Edit3, Plus, Trash2, Check, X, ArrowUpRight, Thermometer } from 'lucide-react';
import { Fragrance, LayeringTierResult, ScentJournalEntry } from '../types/fragrance';
import { ScentProfileChart } from './ScentProfileChart';
import { SeasonalityHeatmapOverlay } from './SeasonalityHeatmapOverlay';
import { buildComparisonHeatmap } from '../utils/seasonalityEngine';

export const SCENT_JOURNAL_STORAGE_KEY = 'scentlab_scent_journal_v1';

type JournalByFragrance = Record<string, ScentJournalEntry[]>;
type JournalScope = 'selected' | 'all';

interface ScentJournalProps {
  bottle: Fragrance;
  activePairing: LayeringTierResult | null;
  onSelectBottle?: (id: string) => void;
  onNotify?: (message: string) => void;
}

function readJournalStore(): JournalByFragrance {
  try {
    const raw = localStorage.getItem(SCENT_JOURNAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as JournalByFragrance;
    }
  } catch {
    // Negeer corrupte localStorage-data
  }
  return {};
}

function formatEntryDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('nl-NL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const ScentJournal: React.FC<ScentJournalProps> = ({
  bottle,
  activePairing,
  onSelectBottle,
  onNotify,
}) => {
  const [journalMap, setJournalMap] = useState<JournalByFragrance>(() => readJournalStore());
  const [scope, setScope] = useState<JournalScope>('selected');
  const [isComposing, setIsComposing] = useState(false);
  const [isHeatmapOpen, setIsHeatmapOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  const seasonalitySummary = useMemo(
    () => buildComparisonHeatmap(bottle, activePairing?.partner ?? null),
    [bottle, activePairing?.partner]
  );

  const [longevityInput, setLongevityInput] = useState<string>('6');
  const [longevityUnknown, setLongevityUnknown] = useState(false);
  const [wearContext, setWearContext] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [scentMemory, setScentMemory] = useState('');
  const [includeActivePairing, setIncludeActivePairing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SCENT_JOURNAL_STORAGE_KEY, JSON.stringify(journalMap));
    } catch {
      // Negeer opslaglimiet-fouten
    }
  }, [journalMap]);

  useEffect(() => {
    setEditingEntryId(null);
    setFormError(null);
    setIncludeActivePairing(Boolean(activePairing));
  }, [bottle.id, activePairing?.partner.id]);

  const selectedEntries = useMemo(
    () => journalMap[bottle.id] ?? [],
    [journalMap, bottle.id]
  );

  const allEntries = useMemo(() => {
    const merged: ScentJournalEntry[] = [];
    for (const list of Object.values(journalMap)) {
      if (Array.isArray(list)) merged.push(...list);
    }
    return merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [journalMap]);

  const visibleEntries = scope === 'selected' ? selectedEntries : allEntries;

  const averageLongevity = useMemo(() => {
    const measured = selectedEntries
      .map((e) => e.longevityHours)
      .filter((h): h is number => typeof h === 'number' && !Number.isNaN(h));
    if (measured.length === 0) return null;
    const sum = measured.reduce((acc, n) => acc + n, 0);
    return (sum / measured.length).toFixed(1);
  }, [selectedEntries]);

  const resetForm = () => {
    setLongevityInput('6');
    setLongevityUnknown(false);
    setWearContext('');
    setPersonalNotes('');
    setScentMemory('');
    setIncludeActivePairing(Boolean(activePairing));
    setEditingEntryId(null);
    setFormError(null);
  };

  const openNewForm = () => {
    resetForm();
    setIsComposing(true);
  };

  const startEditing = (entry: ScentJournalEntry) => {
    setEditingEntryId(entry.id);
    if (entry.longevityHours === null) {
      setLongevityUnknown(true);
      setLongevityInput('6');
    } else {
      setLongevityUnknown(false);
      setLongevityInput(String(entry.longevityHours));
    }
    setWearContext(entry.wearContext);
    setPersonalNotes(entry.personalNotes);
    setScentMemory(entry.scentMemory);
    setIncludeActivePairing(Boolean(entry.layeredWith));
    setFormError(null);
    setIsComposing(true);
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNotes = personalNotes.trim();
    const trimmedMemory = scentMemory.trim();
    const trimmedContext = wearContext.trim();

    if (!trimmedNotes && !trimmedMemory && longevityUnknown) {
      setFormError('Vul minimaal een notitie, geurherinnering of draagduur in.');
      return;
    }

    let parsedHours: number | null = null;
    if (!longevityUnknown) {
      const numeric = Number(longevityInput.replace(',', '.'));
      if (Number.isNaN(numeric) || numeric < 0 || numeric > 48) {
        setFormError('Geef een realistische duurzaamheid tussen 0 en 48 uur op.');
        return;
      }
      parsedHours = Math.round(numeric * 10) / 10;
    }

    const now = new Date().toISOString();

    if (editingEntryId) {
      setJournalMap((prev) => {
        const next: JournalByFragrance = { ...prev };
        for (const [fragId, entries] of Object.entries(next)) {
          if (entries.some((item) => item.id === editingEntryId)) {
            next[fragId] = entries.map((item) =>
              item.id === editingEntryId
                ? {
                    ...item,
                    updatedAt: now,
                    longevityHours: parsedHours,
                    wearContext: trimmedContext,
                    personalNotes: trimmedNotes,
                    scentMemory: trimmedMemory,
                    layeredWith:
                      includeActivePairing && activePairing
                        ? `${activePairing.partner.house} ${activePairing.partner.name}`
                        : item.layeredWith ?? null,
                  }
                : item
            );
          }
        }
        return next;
      });
      onNotify?.('Dagboeknotitie bijgewerkt.');
    } else {
      const newEntry: ScentJournalEntry = {
        id: `journal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fragranceId: bottle.id,
        fragranceHouse: bottle.house,
        fragranceName: bottle.name,
        createdAt: now,
        longevityHours: parsedHours,
        wearContext: trimmedContext,
        personalNotes: trimmedNotes,
        scentMemory: trimmedMemory,
        layeredWith:
          includeActivePairing && activePairing
            ? `${activePairing.partner.house} ${activePairing.partner.name}`
            : null,
      };

      setJournalMap((prev) => ({
        ...prev,
        [bottle.id]: [newEntry, ...(prev[bottle.id] ?? [])],
      }));
      onNotify?.(`Notitie opgeslagen voor ${bottle.house} ${bottle.name}.`);
    }

    setIsComposing(false);
    resetForm();
  };

  const handleDeleteEntry = (fragranceId: string, entryId: string) => {
    setJournalMap((prev) => {
      const remaining = (prev[fragranceId] ?? []).filter((item) => item.id !== entryId);
      const next = { ...prev };
      if (remaining.length === 0) {
        delete next[fragranceId];
      } else {
        next[fragranceId] = remaining;
      }
      return next;
    });
    if (editingEntryId === entryId) {
      setIsComposing(false);
      resetForm();
    }
    onNotify?.('Dagboeknotitie verwijderd.');
  };

  return (
    <section
      className={`relative studio-panel rounded-3xl p-5 flex flex-col gap-3.5 overflow-hidden ${
        isHeatmapOpen ? 'min-h-[490px]' : ''
      }`}
    >
      <SeasonalityHeatmapOverlay
        isOpen={isHeatmapOpen}
        onClose={() => setIsHeatmapOpen(false)}
        bottle={bottle}
        partner={activePairing?.partner ?? null}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D7E2EA]/16">
        <div className="min-w-0">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75">
            Persoonlijk Parfumlogboek · Lokaal opgeslagen
          </div>
          <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] flex items-center gap-2 mt-0.5">
            <BookOpen className="w-4 h-4 text-[#BBCCD7] shrink-0" />
            <span>Scent Journal</span>
          </h2>
          <div className="text-[11px] font-mono text-[#646973] mt-0.5 tabular-nums">
            <span>{selectedEntries.length} voor {bottle.name}</span>
            <span aria-hidden="true"> · </span>
            <span>{allEntries.length} totaal</span>
            {averageLongevity !== null && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-[#BBCCD7]">Gem. {averageLongevity} uur draagduur</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-full bg-[#0C0C0C] border border-[#D7E2EA]/20">
            <button
              type="button"
              onClick={() => setScope('selected')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap shrink-0 ${
                scope === 'selected'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
              }`}
            >
              Deze fles
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition whitespace-nowrap shrink-0 ${
                scope === 'all'
                  ? 'bg-[#D7E2EA] text-[#0C0C0C] font-semibold'
                  : 'text-[#BBCCD7]/70 hover:text-[#D7E2EA]'
              }`}
            >
              Alle ({allEntries.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsHeatmapOpen((prev) => !prev)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              isHeatmapOpen
                ? 'bg-white border-white text-[#0C0C0C] font-semibold'
                : 'bg-[#0C0C0C] hover:bg-[#D7E2EA]/10 border-[#D7E2EA]/30 text-[#D7E2EA]'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5" />
            <span>Seasonality Heatmap</span>
          </button>

          <button
            type="button"
            onClick={isComposing && !editingEntryId ? () => setIsComposing(false) : openNewForm}
            className="studio-cta-pill px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isComposing && !editingEntryId ? 'Sluiten' : 'Nieuwe notitie'}</span>
          </button>
        </div>
      </div>

      {/* Compact Climate & Thermal Window Bar */}
      <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#D7E2EA]/85 min-w-0">
          <span className="text-[#BBCCD7]">Draagklimaat:</span>
          <span>
            {seasonalitySummary.base.known
              ? `${seasonalitySummary.base.optimalTempRange} (${seasonalitySummary.base.peakSeasons})`
              : 'Onbekend'}
          </span>
          {activePairing && seasonalitySummary.partner?.known && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-purple-300">
                {activePairing.partner.name}: {seasonalitySummary.partner.optimalTempRange}
              </span>
            </>
          )}
          {seasonalitySummary.overlapTempRange && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300">
                Combi-overlap: {seasonalitySummary.overlapTempRange}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsHeatmapOpen(true)}
          className="text-[#D7E2EA] hover:text-white underline underline-offset-2 whitespace-nowrap shrink-0 transition"
        >
          Open heatmap-overlay
        </button>
      </div>

      {/* Blend Balance Radar Chart (Recharts) */}
      <ScentProfileChart bottle={bottle} partner={activePairing?.partner ?? null} />

      {/* Entry Composer / Editor */}
      {isComposing && (
        <form
          onSubmit={handleSaveEntry}
          className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/25 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#D7E2EA]">
              {editingEntryId
                ? 'Notitie bewerken'
                : `Observatie vastleggen voor ${bottle.house} ${bottle.name}`}
            </div>
            <button
              type="button"
              onClick={() => {
                setIsComposing(false);
                resetForm();
              }}
              aria-label="Formulier sluiten"
              className="p-1 rounded-full text-[#BBCCD7]/70 hover:text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="journal-longevity"
                className="block text-[11px] font-mono text-[#BBCCD7] mb-1"
              >
                Duurzaamheid op de huid (uren)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="journal-longevity"
                  type="number"
                  min={0}
                  max={48}
                  step="0.5"
                  disabled={longevityUnknown}
                  value={longevityInput}
                  onChange={(e) => setLongevityInput(e.target.value)}
                  className="w-24 px-3 py-1.5 rounded-full bg-[#141414] border border-[#D7E2EA]/25 text-xs font-mono text-[#D7E2EA] focus:outline-none focus:border-[#D7E2EA] disabled:opacity-40"
                />
                <label className="flex items-center gap-1.5 text-[11px] text-[#BBCCD7] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={longevityUnknown}
                    onChange={(e) => setLongevityUnknown(e.target.checked)}
                    className="accent-[#BBCCD7]"
                  />
                  <span>Nog testen</span>
                </label>
              </div>
            </div>

            <div>
              <label
                htmlFor="journal-context"
                className="block text-[11px] font-mono text-[#BBCCD7] mb-1"
              >
                Moment, weer of setting
              </label>
              <input
                id="journal-context"
                type="text"
                value={wearContext}
                onChange={(e) => setWearContext(e.target.value)}
                placeholder="Bijv. Koele herfstavond · Diner buiten"
                className="w-full px-3 py-1.5 rounded-full bg-[#141414] border border-[#D7E2EA]/25 text-xs text-[#D7E2EA] placeholder:text-[#646973] focus:outline-none focus:border-[#D7E2EA]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="journal-notes"
              className="block text-[11px] font-mono text-[#BBCCD7] mb-1"
            >
              Persoonlijke notities &amp; projectie-observatie
            </label>
            <textarea
              id="journal-notes"
              rows={2}
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="Hoe opent de geur op jouw huid? Hoe lang blijft de projectie merkbaar?"
              className="w-full px-3 py-2 rounded-2xl bg-[#141414] border border-[#D7E2EA]/25 text-xs text-[#D7E2EA] placeholder:text-[#646973] focus:outline-none focus:border-[#D7E2EA] resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="journal-memory"
              className="block text-[11px] font-mono text-[#BBCCD7] mb-1"
            >
              Geurherinnering (scent memory)
            </label>
            <textarea
              id="journal-memory"
              rows={2}
              value={scentMemory}
              onChange={(e) => setScentMemory(e.target.value)}
              placeholder="Welke sfeer, plek of herinnering roept deze geur bij je op?"
              className="w-full px-3 py-2 rounded-2xl bg-[#141414] border border-[#D7E2EA]/25 text-xs text-[#D7E2EA] placeholder:text-[#646973] focus:outline-none focus:border-[#D7E2EA] resize-y"
            />
          </div>

          {activePairing && !editingEntryId && (
            <label className="flex items-center gap-2 text-[11px] text-[#BBCCD7] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeActivePairing}
                onChange={(e) => setIncludeActivePairing(e.target.checked)}
                className="accent-[#BBCCD7]"
              />
              <span>
                Koppel actieve layering-partner:{' '}
                <strong className="text-[#D7E2EA]">
                  {activePairing.partner.house} {activePairing.partner.name}
                </strong>
              </span>
            </label>
          )}

          {formError && (
            <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/35 rounded-xl px-3 py-2">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsComposing(false);
                resetForm();
              }}
              className="px-3.5 py-1.5 rounded-full text-xs text-[#BBCCD7] hover:text-[#D7E2EA] bg-[#141414] border border-[#D7E2EA]/25 transition whitespace-nowrap"
            >
              Annuleren
            </button>
            <button
              type="submit"
              className="studio-cta-pill px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{editingEntryId ? 'Wijzigingen opslaan' : 'Opslaan in dagboek'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Entries Timeline */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-2xl bg-[#0C0C0C] border border-[#D7E2EA]/16 p-4 text-xs text-[#BBCCD7]/75 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {scope === 'selected'
              ? `Nog geen persoonlijke notities of geurherinneringen vastgelegd voor ${bottle.house} ${bottle.name}.`
              : 'Je Scent Journal bevat nog geen notities. Leg je eerste draagervaring vast.'}
          </div>
          {!isComposing && (
            <button
              type="button"
              onClick={openNewForm}
              className="px-3.5 py-1.5 rounded-full text-[11px] font-mono text-[#D7E2EA] bg-[#141414] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] border border-[#D7E2EA]/30 transition whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Eerste notitie schrijven
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#D7E2EA]/15">
          {visibleEntries.map((entry) => (
            <article key={entry.id} className="py-3 first:pt-1 last:pb-0 flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono text-[#646973]">
                    <span>{formatEntryDate(entry.createdAt)}</span>
                    {entry.longevityHours !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#BBCCD7]">
                          <Clock className="w-3 h-3" />
                          {entry.longevityHours} uur draagduur
                        </span>
                      </>
                    )}
                    {entry.wearContext && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D7E2EA]/85">{entry.wearContext}</span>
                      </>
                    )}
                    {entry.layeredWith && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-purple-300">Gelayerd met {entry.layeredWith}</span>
                      </>
                    )}
                  </div>

                  {scope === 'all' && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-semibold text-[#D7E2EA]">
                        {entry.fragranceHouse} {entry.fragranceName}
                      </span>
                      {onSelectBottle && entry.fragranceId !== bottle.id && (
                        <button
                          type="button"
                          onClick={() => onSelectBottle(entry.fragranceId)}
                          className="text-[11px] font-mono text-[#BBCCD7] hover:text-[#D7E2EA] inline-flex items-center gap-0.5 transition whitespace-nowrap"
                        >
                          <span>Laad fles</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditing(entry)}
                    aria-label="Notitie bewerken"
                    className="p-1.5 rounded-full text-[#BBCCD7]/70 hover:text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.fragranceId, entry.id)}
                    aria-label="Notitie verwijderen"
                    className="p-1.5 rounded-full text-[#646973] hover:text-rose-300 hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {entry.personalNotes && (
                <p className="text-xs text-[#D7E2EA]/90 leading-relaxed">
                  {entry.personalNotes}
                </p>
              )}

              {entry.scentMemory && (
                <p className="text-xs italic text-[#BBCCD7]/80 leading-relaxed">
                  “{entry.scentMemory}”
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
