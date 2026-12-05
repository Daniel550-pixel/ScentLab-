import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Download, RotateCcw } from 'lucide-react';
import { Fragrance, SprayZoneAllocation } from '../types/fragrance';
import {
  TYPESCRIPT_SCHEMA_BLUEPRINT,
  evaluateAdvancedFusionTelemetry,
  getBottleOlfactoryVectors,
  getBottleSkinScore,
} from '../data/olfactoryEngineering';

interface SchemaBlueprintViewProps {
  bottles: Fragrance[];
  activeBaseId: string;
  activeTopId: string;
  zoneAllocation: SprayZoneAllocation;
  macerationDaysOverrides: Record<string, number>;
  onResetDatabase: () => void;
  onNotify?: (msg: string) => void;
}

export const SchemaBlueprintView: React.FC<SchemaBlueprintViewProps> = ({
  bottles,
  activeBaseId,
  activeTopId,
  zoneAllocation,
  macerationDaysOverrides,
  onResetDatabase,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);

  const catalogBottles = useMemo(
    () => bottles.filter((b) => !b.isPartnerOnly),
    [bottles]
  );

  const activeBase = useMemo(
    () => catalogBottles.find((b) => b.id === activeBaseId) || catalogBottles[0],
    [catalogBottles, activeBaseId]
  );
  const activeTop = useMemo(
    () =>
      catalogBottles.find((b) => b.id === activeTopId) ||
      catalogBottles[1] ||
      catalogBottles[0],
    [catalogBottles, activeTopId]
  );

  const activeTelemetry = useMemo(() => {
    if (!activeBase || !activeTop) return null;
    return evaluateAdvancedFusionTelemetry(
      activeBase,
      activeTop,
      zoneAllocation,
      macerationDaysOverrides
    );
  }, [activeBase, activeTop, zoneAllocation, macerationDaysOverrides]);

  const exportPayload = useMemo(() => {
    const serializedBottles = catalogBottles.map((b) => ({
      id: b.id,
      name: b.name,
      house: b.house,
      segment: b.segment,
      status: b.status || (b.owned ? 'OWNED' : 'CATALOG'),
      concentration: b.concentration,
      layerRole: b.layerRole || (b.temp === 'Fris' ? 'top_lift' : 'base_anchor'),
      inspiredBy: b.inspiredBy || null,
      priceInfo: b.priceInfo || null,
      macerationDays: macerationDaysOverrides[b.id] ?? b.macerationDays ?? 0,
      skinChemistryScore: getBottleSkinScore(b),
      notes: b.notes,
      vectors: getBottleOlfactoryVectors(b),
    }));

    return JSON.stringify(
      {
        system: 'ScentLab 3D Olfactory Studio & Layering Engine (v2.4)',
        exportedAt: new Date().toISOString(),
        activeBlend:
          activeBase && activeTop && activeTelemetry
            ? {
                anchor: {
                  id: activeBase.id,
                  name: activeBase.name,
                  house: activeBase.house,
                },
                topLift: {
                  id: activeTop.id,
                  name: activeTop.name,
                  house: activeTop.house,
                },
                telemetry: activeTelemetry,
              }
            : null,
        sprayZones: zoneAllocation,
        inventoryCount: serializedBottles.length,
        fragrances: serializedBottles,
      },
      null,
      2
    );
  }, [
    catalogBottles,
    activeBase,
    activeTop,
    activeTelemetry,
    zoneAllocation,
    macerationDaysOverrides,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportPayload);
      setCopied(true);
      onNotify?.('JSON payload gekopieerd naar klembord.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Kopiëren mislukt; gebruik Download .json.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scentlab-database-v2.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.('scentlab-database-v2.json gedownload.');
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          'radial-gradient(circle at 50% 16%, #0D1322 0%, #080C16 64%, #050811 100%)',
      }}
    >
      <div className="max-w-[1540px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#38BDF8] flex items-center gap-2">
              <Code2 className="w-3.5 h-3.5" />
              <span>Core Architecture &amp; Persistence Payload</span>
            </p>
            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white mt-1.5">
              Schema &amp; Live JSON Blueprint
            </h1>
            <p className="text-xs sm:text-sm text-[#9FB2C9] max-w-2xl mt-1.5">
              Inspecteer het volledige TypeScript datamodel (v2.4) en exporteer de actieve 6-assige telemetrie, zone-verdeling en gecureerde flacon-database als JSON.
            </p>
          </div>
          <div className="text-[11px] font-mono text-[#9FB2C9] tabular-nums uppercase tracking-wider">
            {catalogBottles.length} Flacons · 8 Spray Zones
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* TypeScript Schema */}
          <section className="lg:col-span-6 optical-instrument rounded-3xl p-5 flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#38BDF8]">
                  Part 1 · Core Architecture
                </span>
                <h2 className="text-base font-semibold text-white mt-0.5">
                  TypeScript Data Model &amp; Telemetry Interfaces
                </h2>
              </div>
              <button
                type="button"
                onClick={onResetDatabase}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg optical-well hover:border-white/25 text-xs font-mono text-[#D7E2EA] hover:text-white transition cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset DB</span>
              </button>
            </div>
            <pre className="flex-1 bg-[#050811] border border-white/10 rounded-2xl p-4 text-[11px] font-mono text-[#cfd8e3] overflow-x-auto leading-relaxed">
              {TYPESCRIPT_SCHEMA_BLUEPRINT}
            </pre>
          </section>

          {/* Live JSON Export */}
          <section className="lg:col-span-6 optical-instrument rounded-3xl p-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                  PWA / Tauri Persistence Payload
                </span>
                <h2 className="text-base font-semibold text-white mt-0.5 tabular-nums">
                  Live Database &amp; Active Telemetry ({catalogBottles.length} Entities)
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg optical-well hover:border-white/25 text-xs font-mono text-white transition cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#38BDF8]/18 hover:bg-[#38BDF8]/28 border border-[#38BDF8]/40 text-xs font-mono text-[#BAE6FD] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>
            <pre className="flex-1 max-h-[580px] bg-[#050811] border border-white/10 rounded-2xl p-4 text-[11px] font-mono text-emerald-300/90 overflow-auto leading-relaxed">
              {exportPayload}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
};
