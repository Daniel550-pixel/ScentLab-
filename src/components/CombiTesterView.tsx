import React, { useEffect, useState } from 'react';
import { Sparkles, Loader2, ArrowLeftRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AiLayeringAnalysis, Fragrance } from '../types/fragrance';
import { analyzeCombination, analyzeOlfactoryAxes } from '../utils/layeringEngine';
import { UnifiedCausticStage3D } from './UnifiedCausticStage3D';

interface CombiTesterViewProps {
  bottles: Fragrance[];
  initialBottleId: string;
  onInspectIn3D: (id: string) => void;
}

export const CombiTesterView: React.FC<CombiTesterViewProps> = ({
  bottles,
  initialBottleId,
  onInspectIn3D,
}) => {
  const selectable = bottles.filter((b) => !b.isPartnerOnly);
  const [bottleAId, setBottleAId] = useState(initialBottleId);
  const [bottleBId, setBottleBId] = useState(
    selectable.find((b) => b.id !== initialBottleId)?.id || selectable[0]?.id || ''
  );

  const [aiAnalysis, setAiAnalysis] = useState<AiLayeringAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [causticViewMode, setCausticViewMode] = useState<'dual' | 'solo_a' | 'solo_b'>('dual');

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
  }, [bottleAId, bottleBId]);

  const bottleA = selectable.find((b) => b.id === bottleAId) || selectable[0];
  const bottleB = selectable.find((b) => b.id === bottleBId) || selectable[1] || selectable[0];

  const isSame = bottleA.id === bottleB.id;
  const combo = !isSame ? analyzeCombination(bottleA, bottleB) : null;
  const axesA = analyzeOlfactoryAxes(bottleA);
  const axesB = analyzeOlfactoryAxes(bottleB);

  const swapBottles = () => {
    setBottleAId(bottleB.id);
    setBottleBId(bottleA.id);
  };

  const runAiAnalysis = async () => {
    if (!combo) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/analyze-layering', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base: bottleA,
          partner: bottleB,
          tier: 'Vrije Combi Vergelijking',
          guideRule: combo.matchedGuideRule,
          localAnalysis: {
            sharedNotes: combo.sharedNotes,
            complementaryNotes: combo.complementaryNotes,
            families: combo.families,
            concentrationRelation: combo.concentrationRelation,
            expectedBalance: combo.expectedBalance,
            intensityLabel: combo.intensityLabel,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'AI-analyse kon niet worden uitgevoerd.');
        return;
      }
      setAiAnalysis(data);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? `Netwerkfout: ${err.message}` : 'Netwerkfout bij AI-analyse.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-[1560px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-5">
      {/* Header & Bottle Selectors */}
      <section className="studio-panel rounded-3xl p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#D7E2EA]/16">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/75">
              Vrij Layering Laboratorium
            </div>
            <h1 className="hero-heading text-3xl sm:text-5xl font-black uppercase tracking-tight leading-none mt-2">
              Combi Tester
            </h1>
            <p className="text-xs sm:text-sm text-[#BBCCD7]/85 mt-3 max-w-2xl">
              Vergelijk twee willekeurige parfums uit de Excel-matrix, SCENTLAB-database of je eigen toevoegingen.
            </p>
          </div>
          <button
            type="button"
            onClick={swapBottles}
            className="px-4 py-2 rounded-full text-xs font-mono bg-[#0C0C0C] hover:bg-[#D7E2EA] hover:text-[#0C0C0C] border border-[#D7E2EA]/30 text-[#D7E2EA] transition flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Wissel flessen</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#BBCCD7] mb-1.5">
              01 · Parfum A (Basis)
            </label>
            <select
              value={bottleA.id}
              onChange={(e) => setBottleAId(e.target.value)}
              className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2.5 text-sm text-[#D7E2EA] outline-none"
            >
              {selectable.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.house} — {f.name} ({f.concentration})
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center justify-between text-xs text-[#646973]">
              <span>
                {bottleA.segment} ·{' '}
                {bottleA.notes.length ? `${bottleA.notes.length} bekende noten` : 'Noten onbekend'}
              </span>
              <button
                type="button"
                onClick={() => onInspectIn3D(bottleA.id)}
                className="text-[#D7E2EA] hover:underline font-mono"
              >
                Toon in 3D
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-purple-300 mb-1.5">
              02 · Parfum B (Partner)
            </label>
            <select
              value={bottleB.id}
              onChange={(e) => setBottleBId(e.target.value)}
              className="w-full bg-[#0C0C0C] border border-[#D7E2EA]/25 focus:border-[#D7E2EA] rounded-2xl px-3.5 py-2.5 text-sm text-[#D7E2EA] outline-none"
            >
              {selectable.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.house} — {f.name} ({f.concentration})
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center justify-between text-xs text-[#646973]">
              <span>
                {bottleB.segment} ·{' '}
                {bottleB.notes.length ? `${bottleB.notes.length} bekende noten` : 'Noten onbekend'}
              </span>
              <button
                type="button"
                onClick={() => onInspectIn3D(bottleB.id)}
                className="text-purple-300 hover:underline font-mono"
              >
                Toon in 3D
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3D Caustic Pedestal Comparison Stage */}
      <section className="studio-panel rounded-3xl overflow-hidden border border-[#D7E2EA]/16 bg-[#0a0a0c]">
        <div className="px-5 py-3 border-b border-[#D7E2EA]/12 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#BBCCD7]">
            3D Caustic Podium · {bottleA.name} {causticViewMode === 'dual' ? `× ${bottleB.name}` : ''}
          </div>
          <div className="inline-flex items-center p-0.5 rounded-full bg-[#121318] border border-white/15">
            {(
              [
                { key: 'dual', label: 'Dual Caustic' },
                { key: 'solo_a', label: 'Solo A' },
                { key: 'solo_b', label: 'Solo B' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCausticViewMode(opt.key)}
                className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition cursor-pointer ${
                  causticViewMode === opt.key
                    ? 'bg-[#D7E2EA] text-[#0a0a0c] font-semibold'
                    : 'text-[#BBCCD7]/75 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <UnifiedCausticStage3D
          mode={causticViewMode === 'dual' && !isSame ? 'dual' : 'solo'}
          bottle={causticViewMode === 'solo_b' ? bottleB : bottleA}
          partnerBottle={causticViewMode === 'dual' && !isSame ? bottleB : null}
          monumentalText="SCENTLAB"
          showMonumentalText={true}
          enableOrbit={true}
          enableZoom={false}
          lightingWarmth={0.5}
          tiltDeg={14}
          backdropColorHex="#0a0a0c"
          onBottleClick={onInspectIn3D}
          className="h-[340px] sm:h-[400px]"
        />
      </section>

      {isSame || !combo ? (
        <div className="studio-panel rounded-3xl p-6 text-center text-sm text-[#BBCCD7]/75">
          Selecteer twee verschillende parfums om ze te vergelijken en een sprayprotocol te genereren.
        </div>
      ) : (
        <>
          {combo.missingDataNotice && (
            <div className="flex items-start gap-2.5 text-xs text-[#D7E2EA] bg-[#141414] border border-[#D7E2EA]/25 rounded-2xl p-4">
              <AlertCircle className="w-4 h-4 text-[#BBCCD7] shrink-0 mt-0.5" />
              <span>{combo.missingDataNotice}</span>
            </div>
          )}

          {/* Comparison Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Side-by-Side Olfactory Comparison */}
            <section className="lg:col-span-7 studio-panel rounded-3xl p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-[#D7E2EA]/16 pb-3">
                <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA]">
                  Vergelijking geurprofielen &amp; dimensies
                </h2>
                <span className="text-xs font-mono text-[#BBCCD7]">
                  {combo.concentrationRelation}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-mono text-[#D7E2EA] font-semibold mb-1">
                    {bottleA.house} — {bottleA.name}
                  </div>
                  <div className="text-[#BBCCD7]/85">
                    Noten: {bottleA.notes.length ? bottleA.notes.join(', ') : 'Onbekend (niet in bron)'}
                  </div>
                  <div className="text-[#646973] font-mono mt-1 tabular-nums">
                    Zwaarte: {bottleA.heaviness !== null ? `${bottleA.heaviness}/10` : 'Onbekend'} · Karakter: {bottleA.temp}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-purple-300 font-semibold mb-1">
                    {bottleB.house} — {bottleB.name}
                  </div>
                  <div className="text-[#BBCCD7]/85">
                    Noten: {bottleB.notes.length ? bottleB.notes.join(', ') : 'Onbekend (niet in bron)'}
                  </div>
                  <div className="text-[#646973] font-mono mt-1 tabular-nums">
                    Zwaarte: {bottleB.heaviness !== null ? `${bottleB.heaviness}/10` : 'Onbekend'} · Karakter: {bottleB.temp}
                  </div>
                </div>
              </div>

              {/* Combined Olfactory Axes */}
              <div className="pt-4 border-t border-[#D7E2EA]/16">
                <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-[#BBCCD7]/75 mb-3">
                  Gecombineerde geurdimensies
                </h3>
                {combo.combinedAxes.known ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    {[
                      { label: 'Zoetheid', val: combo.combinedAxes.zoetheid },
                      { label: 'Frisheid', val: combo.combinedAxes.frisheid },
                      { label: 'Donkerte', val: combo.combinedAxes.donkerte },
                      { label: 'Warmte', val: combo.combinedAxes.warmte },
                      { label: 'Hout', val: combo.combinedAxes.hout },
                      { label: 'Oud', val: combo.combinedAxes.oud },
                    ].map((ax) => (
                      <div key={ax.label}>
                        <div className="flex justify-between font-mono mb-1 tabular-nums">
                          <span className="text-[#BBCCD7]/80">{ax.label}</span>
                          <span className="text-[#D7E2EA] font-semibold">{ax.val}/10</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#0C0C0C] rounded-full overflow-hidden border border-[#D7E2EA]/16">
                          <div
                            className="h-full bg-gradient-to-r from-[#646973] to-[#BBCCD7] rounded-full"
                            style={{ width: `${((ax.val ?? 0) / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#646973]">
                    Onbekend — {axesA.known ? '' : `${bottleA.name} `}
                    {!axesA.known && !axesB.known ? 'en ' : ''}
                    {axesB.known ? '' : `${bottleB.name} `}
                    heeft geen vermelde geurnoten in het bronbestand.
                  </p>
                )}
              </div>

              {/* Shared / Complementary / Balance */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#D7E2EA]/16 text-xs">
                <div>
                  <dt className="font-mono text-[#646973]">Overeenkomstige geurnoten</dt>
                  <dd className="text-[#D7E2EA] mt-1">
                    {bottleA.notes.length && bottleB.notes.length
                      ? combo.sharedNotes.length
                        ? combo.sharedNotes.join(', ')
                        : 'Geen directe overlap'
                      : 'Onbekend'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[#646973]">Complementaire geurnoten</dt>
                  <dd className="text-[#D7E2EA] mt-1">
                    {combo.complementaryNotes.length ? combo.complementaryNotes.join(', ') : 'Onbekend'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[#646973]">Geurfamilies</dt>
                  <dd className="text-[#D7E2EA] mt-1">
                    {combo.families.length ? combo.families.join(' · ') : 'Onbekend'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[#646973]">Verwachte balans</dt>
                  <dd className="text-[#BBCCD7]/90 mt-1">{combo.expectedBalance}</dd>
                </div>
              </dl>
            </section>

            {/* Right: Spray Protocol & AI Trigger */}
            <section className="lg:col-span-5 studio-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA] mb-1">
                  Praktisch sprayprotocol
                </h2>
                <p className="text-xs text-[#646973] mb-4">{combo.protocol.dataBasis}</p>

                <ol className="space-y-3 text-xs">
                  <li className="pb-2.5 border-b border-[#D7E2EA]/14">
                    <div className="font-mono text-[#BBCCD7]">1. Eerst aanbrengen</div>
                    <div className="text-[#D7E2EA] font-semibold mt-0.5">
                      {combo.protocol.first.house} — {combo.protocol.first.name}
                    </div>
                    <div className="text-[#BBCCD7]/85 mt-0.5">{combo.protocol.spraysFirst}</div>
                    <div className="text-[#646973] mt-0.5">Plaatsing: {combo.protocol.placementFirst}</div>
                  </li>
                  <li className="pb-2.5 border-b border-[#D7E2EA]/14">
                    <div className="font-mono text-[#646973]">Wachttijd</div>
                    <div className="text-[#D7E2EA]/90 mt-0.5">{combo.protocol.waitTime}</div>
                  </li>
                  <li className="pb-2.5 border-b border-[#D7E2EA]/14">
                    <div className="font-mono text-purple-300">2. Daarna aanbrengen</div>
                    <div className="text-[#D7E2EA] font-semibold mt-0.5">
                      {combo.protocol.second.house} — {combo.protocol.second.name}
                    </div>
                    <div className="text-[#BBCCD7]/85 mt-0.5">{combo.protocol.spraysSecond}</div>
                    <div className="text-[#646973] mt-0.5">Plaatsing: {combo.protocol.placementSecond}</div>
                  </li>
                  <li>
                    <div className="font-mono text-[#646973]">Verwachte geurontwikkeling</div>
                    <div className="text-[#BBCCD7]/90 mt-0.5 leading-relaxed">
                      {combo.protocol.expectedDevelopment}
                    </div>
                  </li>
                </ol>

                {combo.matchedGuideRule && (
                  <div className="mt-4 pt-3 border-t border-[#D7E2EA]/14 text-xs">
                    <div className="font-mono text-[#D7E2EA]">
                      Excel Concentratiegids: {combo.matchedGuideRule.type}
                    </div>
                    <div className="text-[#BBCCD7]/80 mt-0.5">{combo.matchedGuideRule.effect}</div>
                  </div>
                )}

                <p className="mt-3 text-[11px] text-[#646973]">
                  {combo.protocol.isExperimentalDisclaimer}
                </p>
              </div>

              <button
                type="button"
                onClick={runAiAnalysis}
                disabled={aiLoading}
                className="studio-cta-pill w-full py-2.5 px-5 rounded-full disabled:opacity-60 font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI-analyse uitvoeren...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Voer 9-punts AI-analyse uit (Gemini)</span>
                  </>
                )}
              </button>
            </section>
          </div>

          {aiError && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-xs text-rose-200">
              {aiError}
            </div>
          )}

          {aiAnalysis && (
            <section className="studio-panel rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D7E2EA]/16 mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#BBCCD7]" />
                  <h3 className="text-base font-bold uppercase tracking-tight text-[#D7E2EA]">
                    AI-layeringanalyse (voorspelling)
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#BBCCD7]">
                  AI-voorspelling · {aiAnalysis.model}
                </span>
              </div>

              <p className="text-xs text-[#646973] mb-4">{aiAnalysis.bronverantwoording}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {[
                  { title: '1. Combinatieoverzicht', body: aiAnalysis.combinatieoverzicht },
                  { title: '2. Geurprofielen', body: aiAnalysis.geurprofielen },
                  { title: '3. Overeenkomsten', body: aiAnalysis.overeenkomsten },
                  { title: '4. Complementaire eigenschappen', body: aiAnalysis.complementaireEigenschappen },
                  { title: '5. Mogelijke conflicten', body: aiAnalysis.mogelijkeConflicten },
                  { title: '6. Concentratieanalyse', body: aiAnalysis.concentratieanalyse },
                  { title: '7. Verwachte performance', body: aiAnalysis.verwachtePerformance },
                  { title: '8. Sprayprotocol', body: aiAnalysis.sprayprotocol },
                  { title: '9. Eindbeoordeling', body: aiAnalysis.eindbeoordeling },
                ].map((sec) => (
                  <div key={sec.title} className="py-2 border-t border-[#D7E2EA]/14">
                    <div className="font-mono text-[#BBCCD7] font-semibold mb-1">{sec.title}</div>
                    <p className="text-[#D7E2EA]/90 leading-relaxed">{sec.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
