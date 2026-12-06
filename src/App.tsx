import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Copy,
  Crown,
  Database,
  Download,
  Droplets,
  Flame,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  User,
  Wind,
} from 'lucide-react';
import {
  ConcentrationType,
  FragranceEntity,
  INITIAL_FRAGRANCES,
  INITIAL_SPRAY_ZONES,
  LAYERING_PRESETS,
  LayeringPreset,
  LayeringRole,
  NICHE_HOUSES_MATRIX,
  SprayZoneState,
  TYPESCRIPT_BLUEPRINT,
  calculateTelemetry,
} from './data/globalCatalog';
import { BottleStudioStage } from './components/BottleStudioStage';
import { LongevityCurveChart } from './components/LongevityCurveChart';
import { AnatomicalBodyMap } from './components/AnatomicalBodyMap';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

type ViewMode = 'landing' | 'workspace';
type WorkspaceTab = 'studio' | 'bodymap' | 'vault' | 'niche' | 'blueprint';
type VaultFilter = 'ALL' | 'COLLECTION';

const STORAGE_KEY = 'scentlab_global_studio_v4';

export default function App() {
  const [fragrances, setFragrances] = useState<FragranceEntity[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.fragrances) && parsed.fragrances.length > 0) {
          return parsed.fragrances;
        }
      }
    } catch {
      // Fallback to global sample catalog
    }
    return INITIAL_FRAGRANCES;
  });

  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [tabTransitionKey, setTabTransitionKey] = useState(0);

  // Studio Blend State
  const [anchorId, setAnchorId] = useState<string>('afnan-9pm');
  const [topLiftId, setTopLiftId] = useState<string>('boss-bottled-unlimited');
  const [activePresetId, setActivePresetId] = useState<string>('mint-vanilla-contrast');
  const [filterToCollection, setFilterToCollection] = useState<boolean>(false);
  const [sprayZones, setSprayZones] = useState<SprayZoneState[]>(INITIAL_SPRAY_ZONES);

  // Catalog & Optional Collection Filters
  const [vaultTab, setVaultTab] = useState<VaultFilter>('ALL');
  const [houseFilter, setHouseFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Custom Bottle Form
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newBottle, setNewBottle] = useState<{
    name: string;
    house: string;
    inUserCollection: boolean;
    concentration: ConcentrationType;
    role: LayeringRole;
    inspiredBy: string;
    topNote: string;
    baseNote: string;
  }>({
    name: '',
    house: '',
    inUserCollection: true,
    concentration: 'EDP',
    role: 'TOP_LIFT',
    inspiredBy: '',
    topNote: 'Bergamot',
    baseNote: 'Cedarwood',
  });

  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ fragrances }));
    } catch {
      // Ignore storage errors
    }
  }, [fragrances]);

  const userCollection = useMemo(
    () => fragrances.filter((f) => f.inUserCollection),
    [fragrances]
  );

  const selectorPool = useMemo(() => {
    if (filterToCollection && userCollection.length > 0) {
      return userCollection;
    }
    return fragrances;
  }, [filterToCollection, userCollection, fragrances]);

  const anchor = useMemo(
    () => fragrances.find((f) => f.id === anchorId) || fragrances[0],
    [fragrances, anchorId]
  );

  const topLift = useMemo(
    () => fragrances.find((f) => f.id === topLiftId) || fragrances[1] || fragrances[0],
    [fragrances, topLiftId]
  );

  const telemetry = useMemo(
    () => calculateTelemetry(anchor, topLift, sprayZones),
    [anchor, topLift, sprayZones]
  );

  const navigateToTab = (tabId: WorkspaceTab) => {
    setViewMode('workspace');
    setActiveTab(tabId);
    setTabTransitionKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const applyPreset = (preset: LayeringPreset, enterStudio = false) => {
    setActivePresetId(preset.id);
    setAnchorId(preset.anchorId);
    setTopLiftId(preset.topLiftId);
    setSprayZones((prev) =>
      prev.map((z) => {
        if (z.zoneId === 'chest')
          return { ...z, anchorSprays: preset.anchorSprays, topLiftSprays: 0 };
        if (z.zoneId === 'collarbone-l') return { ...z, anchorSprays: 0, topLiftSprays: 1 };
        if (z.zoneId === 'collarbone-r') return { ...z, anchorSprays: 0, topLiftSprays: 1 };
        if (z.zoneId === 'neck-l')
          return { ...z, anchorSprays: 0, topLiftSprays: Math.max(0, preset.topLiftSprays - 2) };
        return { ...z, anchorSprays: 0, topLiftSprays: 0 };
      })
    );
    if (enterStudio) {
      navigateToTab('studio');
    }
  };

  const toggleCollectionStatus = (id: string) => {
    setFragrances((prev) =>
      prev.map((f) => (f.id === id ? { ...f, inUserCollection: !f.inUserCollection } : f))
    );
  };

  const incrementMaceration = (id: string, days: number) => {
    setFragrances((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, macerationDays: Math.max(0, f.macerationDays + days) } : f
      )
    );
  };

  const handleAddCustomBottle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBottle.name.trim() || !newBottle.house.trim()) return;
    const isLift = newBottle.role === 'TOP_LIFT';
    const created: FragranceEntity = {
      id: `custom-${Date.now()}`,
      name: newBottle.name.trim(),
      house: newBottle.house.trim(),
      line: 'Custom Entry',
      inUserCollection: Boolean(newBottle.inUserCollection),
      concentration: newBottle.concentration,
      role: newBottle.role,
      inspiredBy: newBottle.inspiredBy.trim() || 'Custom Olfactory Profile',
      priceTag: newBottle.inUserCollection ? 'My Collection' : 'Global Catalog',
      macerationDays: 0,
      macerationTargetDays: 45,
      skinChemistryScore: 8.6,
      notes: {
        top: [newBottle.topNote || 'Citrus'],
        heart: ['Aromatic Accord'],
        base: [newBottle.baseNote || 'Woods'],
      },
      vectors: {
        freshGreen: isLift ? 7.8 : 2.5,
        citrusAquatic: isLift ? 7.5 : 2.0,
        woodyEarthy: 6.5,
        spicyResinous: isLift ? 3.5 : 7.5,
        sweetGourmand: isLift ? 3.0 : 7.2,
        leatherSmoky: isLift ? 1.5 : 5.0,
      },
      bottleStyle: {
        liquidColor: isLift ? '#10B981' : '#F59E0B',
        glassTint: isLift ? '#064E3B' : '#78350F',
        capFinish: 'silver',
        shape: 'tall-modern',
      },
    };
    setFragrances((prev) => [created, ...prev]);
    if (created.role === 'ANCHOR') setAnchorId(created.id);
    if (created.role === 'TOP_LIFT') setTopLiftId(created.id);
    setNewBottle({
      name: '',
      house: '',
      inUserCollection: true,
      concentration: 'EDP',
      role: 'TOP_LIFT',
      inspiredBy: '',
      topNote: 'Bergamot',
      baseNote: 'Cedarwood',
    });
    setShowAddForm(false);
  };

  const filteredVaultFragrances = useMemo(() => {
    return fragrances.filter((f) => {
      const matchesStatus = vaultTab === 'ALL' || f.inUserCollection;
      const matchesHouse =
        houseFilter === 'ALL' ||
        (houseFilter === 'DESIGNER_HOUSE'
          ? !['Afnan', 'Mykonos', 'House of Thêom', 'Jean Paul Gaultier', 'Lattafa'].includes(
              f.house
            )
          : f.house === houseFilter);
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.house.toLowerCase().includes(q) ||
        f.inspiredBy.toLowerCase().includes(q) ||
        [...f.notes.top, ...f.notes.heart, ...f.notes.base].some((n) =>
          n.toLowerCase().includes(q)
        );
      return matchesStatus && matchesHouse && matchesSearch;
    });
  }, [fragrances, vaultTab, houseFilter, searchQuery]);

  const exportPayload = useMemo(
    () =>
      JSON.stringify(
        {
          system: 'ScentLab Global Fragrance Layering Studio',
          exportedAt: new Date().toISOString(),
          collectionCount: userCollection.length,
          catalogCount: fragrances.length,
          activeBlend: {
            anchor: {
              id: anchor.id,
              name: anchor.name,
              house: anchor.house,
              inUserCollection: anchor.inUserCollection,
            },
            topLift: {
              id: topLift.id,
              name: topLift.name,
              house: topLift.house,
              inUserCollection: topLift.inUserCollection,
            },
            telemetry,
          },
          sprayZones,
          fragrances,
        },
        null,
        2
      ),
    [userCollection.length, fragrances, anchor, topLift, telemetry, sprayZones]
  );

  const handleCopyBlueprint = () => {
    void navigator.clipboard.writeText(exportPayload);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scentlab-global-studio.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'studio', label: 'Layering Lab', icon: Layers },
    { id: 'bodymap', label: 'Spray Zones', icon: User },
    { id: 'vault', label: 'Collection', icon: Database },
    { id: 'niche', label: 'Niche Profiles', icon: Crown },
    { id: 'blueprint', label: 'Schema', icon: Code2 },
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans selection:bg-cyan-500/30 overflow-x-hidden flex flex-col">
      {/* =====================================================================
          TOP BAR (Single-row, 3-zone contract)
         ===================================================================== */}
      <header className="sticky top-0 z-40 bg-[#070B14]/90 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setViewMode('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-md"
          >
            ScentLab
          </button>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('landing');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                viewMode === 'landing'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              Overview
            </button>

            {navItems.map((tab) => {
              const isActive = viewMode === 'workspace' && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateToTab(tab.id)}
                  className={`py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-white border-cyan-400'
                      : 'text-slate-400 border-transparent hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'workspace' && activeTab === 'vault') {
                  setShowAddForm(true);
                } else {
                  navigateToTab('studio');
                }
              }}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-semibold text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              {viewMode === 'workspace' && activeTab === 'vault' ? 'Add Bottle' : 'Launch Lab'}
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MODE A: EDITORIAL OVERVIEW LANDING PAGE
         ===================================================================== */}
      {viewMode === 'landing' && (
        <main key="landing-view" className="flex-1 animate-scent-view">
          <section className="relative border-b border-slate-800/70 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-mono tracking-wider text-cyan-400">
                  Global Fragrance Layering · Olfactory Contrast Studio
                </p>

                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
                  Engineer{' '}
                  <span className="bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                    Olfactory Contrast
                  </span>{' '}
                  With Any Bottles.
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Built for fragrance enthusiasts worldwide. Pair any{' '}
                  <strong className="text-amber-300 font-medium">Base-Heavy Anchor</strong> with a
                  crisp <strong className="text-emerald-300 font-medium">Top-Lift</strong> from the
                  open catalog of {fragrances.length} bottles or add your own—personal shelf tracking
                  is completely optional.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigateToTab('studio')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/15 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-300"
                  >
                    <span>Launch Layering Lab</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateToTab('vault')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/90 text-slate-200 font-medium text-sm transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
                  >
                    <Database className="w-4 h-4 text-amber-400" />
                    <span>Browse Catalog / Optional Shelf</span>
                  </button>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                  <span className="font-mono text-slate-500">Quick Routes ·</span>
                  {[
                    { id: 'bodymap' as WorkspaceTab, label: 'Spray Zones' },
                    { id: 'niche' as WorkspaceTab, label: 'Niche Profiles' },
                    { id: 'blueprint' as WorkspaceTab, label: 'Schema & Export' },
                  ].map((route) => (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => navigateToTab(route.id)}
                      className="text-slate-300 hover:text-cyan-300 underline decoration-slate-700 underline-offset-4 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {route.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <BottleStudioStage
                  anchor={anchor}
                  topLift={topLift}
                  telemetry={telemetry}
                  compact
                />
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#0D1322]/90 border border-slate-800/80 text-xs">
                  <span className="text-slate-400 truncate">
                    Active Blend ·{' '}
                    <strong className="text-white font-medium">
                      {anchor.house} {anchor.name}
                    </strong>{' '}
                    + <strong className="text-emerald-300 font-medium">{topLift.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateToTab('studio')}
                    className="font-mono text-cyan-400 hover:text-cyan-300 shrink-0 ml-3 cursor-pointer whitespace-nowrap"
                  >
                    Tune Blend →
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Formulation Methodology */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-b border-slate-800/70">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
              <div>
                <p className="text-xs font-mono text-cyan-400">Core Formulation Method</p>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Base-Heavy Anchor + Top-Lift Architecture
                </h2>
              </div>
              <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                Balance dense, warm bases with bright, volatile lifts to sustain projection without
                indoor heat fatigue.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-400">01 · Foundation</span>
                  <Flame className="w-4 h-4 text-amber-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Base-Heavy Anchor</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Resinous, woody, spicy, or sweet bases placed low on the chest for multi-hour depth
                  and longevity.
                </p>
              </div>

              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-emerald-400">02 · Ventilation</span>
                  <Wind className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Crisp Top-Lift</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Citrus, green, minty, or aquatic profiles placed higher on collarbones and neck to
                  lift the opening and keep air breathable.
                </p>
              </div>

              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-400">03 · Telemetry</span>
                  <Compass className="w-4 h-4 text-cyan-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Tension &amp; Heat Guard</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Real-time readouts for olfactory tension, cloying risk across indoor/outdoor
                  shifts, projection, longevity, and sillage.
                </p>
              </div>
            </div>
          </section>

          {/* Optional Starter Recipes */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
              <div>
                <p className="text-xs font-mono text-emerald-400">Optional Starter Presets</p>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Sample Layering Recipes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateToTab('studio')}
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Full Layering Lab <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {LAYERING_PRESETS.slice(0, 6).map((preset) => {
                const aFrag = fragrances.find((f) => f.id === preset.anchorId);
                const tFrag = fragrances.find((f) => f.id === preset.topLiftId);
                return (
                  <div
                    key={preset.id}
                    className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/90 hover:border-cyan-500/40 p-5 flex flex-col justify-between transition group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mb-2 tabular-nums">
                        <span className="text-cyan-400">Starter Recipe</span>
                        <span>{preset.longevityLabel}</span>
                      </div>

                      <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
                        {preset.title}
                      </h3>
                      <div className="text-xs font-mono text-amber-300/90 mt-0.5 mb-3">
                        {preset.nicheTarget}
                      </div>

                      <div className="space-y-1.5 text-xs py-3 border-y border-slate-800/80 mb-3 tabular-nums">
                        <div className="flex justify-between gap-2">
                          <span className="text-amber-400 font-mono">
                            Anchor ({preset.anchorSprays}x)
                          </span>
                          <span className="text-slate-200 font-medium truncate">{aFrag?.name}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-emerald-400 font-mono">
                            Top-Lift ({preset.topLiftSprays}x)
                          </span>
                          <span className="text-slate-200 font-medium truncate">{tFrag?.name}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed mb-4">{preset.notes}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => applyPreset(preset, true)}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-800/90 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/40 text-xs font-mono text-white hover:text-cyan-300 flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <span>Load Recipe in Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          MODE B: WORKSPACE TABS
         ===================================================================== */}
      {viewMode === 'workspace' && (
        <main
          key={`${activeTab}-${tabTransitionKey}`}
          className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-scent-view"
        >
          {/* TAB 1: LAYERING LAB */}
          {activeTab === 'studio' && (
            <div className="space-y-6">
              {/* Starter Presets Strip */}
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono tracking-wider text-slate-300">
                    Optional Starter Presets
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Select a starter recipe or pick any bottles independently below
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {LAYERING_PRESETS.slice(0, 5).map((preset) => {
                    const isSelected = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset, false)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800/95 border-cyan-500/60 shadow-md'
                            : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 mb-1 tabular-nums">
                          <span className="text-cyan-300">Preset</span>
                          <span>{preset.longevityLabel}</span>
                        </div>
                        <div className="text-xs font-semibold text-white truncate">
                          {preset.title}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {preset.nicheTarget}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3-Column Workbench */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Bottle Selectors & Heat Guard */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="text-xs font-mono text-slate-400">Bottle Pool</span>
                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setFilterToCollection(false)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap tabular-nums ${
                          !filterToCollection
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        All Catalog ({fragrances.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterToCollection(true)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono transition cursor-pointer whitespace-nowrap tabular-nums ${
                          filterToCollection
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                      >
                        My Shelf ({userCollection.length})
                      </button>
                    </div>
                  </div>

                  {/* Base-Heavy Anchor Selector */}
                  <div className="rounded-2xl bg-[#0D1322]/90 border border-amber-500/25 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" /> 1. Base-Heavy Anchor
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {anchor.concentration}
                      </span>
                    </div>

                    <select
                      aria-label="Select Base-Heavy Anchor fragrance"
                      value={anchor.id}
                      onChange={(e) => {
                        setAnchorId(e.target.value);
                        setActivePresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                    >
                      {selectorPool.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.house} — {f.name} ({f.concentration})
                        </option>
                      ))}
                    </select>

                    <div className="mt-2.5 text-xs text-slate-300 pt-2.5 border-t border-slate-800/80">
                      <span className="text-slate-400">Profile · </span>
                      <span>{anchor.inspiredBy}</span>
                    </div>

                    <div className="mt-2 text-[11px] font-mono text-amber-200/85">
                      Base · {anchor.notes.base.join(' · ')}
                    </div>
                  </div>

                  {/* Top-Lift Selector */}
                  <div className="rounded-2xl bg-[#0D1322]/90 border border-emerald-500/25 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <Wind className="w-3.5 h-3.5" /> 2. Top-Lift Layer
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {topLift.concentration}
                      </span>
                    </div>

                    <select
                      aria-label="Select Top-Lift fragrance"
                      value={topLift.id}
                      onChange={(e) => {
                        setTopLiftId(e.target.value);
                        setActivePresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                    >
                      {selectorPool.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.house} — {f.name} ({f.concentration})
                        </option>
                      ))}
                    </select>

                    <div className="mt-2.5 text-xs text-slate-300 pt-2.5 border-t border-slate-800/80">
                      <span className="text-slate-400">Profile · </span>
                      <span>{topLift.inspiredBy}</span>
                    </div>

                    <div className="mt-2 text-[11px] font-mono text-emerald-200/85">
                      Top · {topLift.notes.top.join(' · ')}
                    </div>
                  </div>

                  {/* Heat Guard */}
                  <div
                    className={`rounded-2xl p-4 border ${
                      telemetry.cloyingRisk === 'HIGH'
                        ? 'bg-rose-950/30 border-rose-500/40'
                        : telemetry.cloyingRisk === 'MODERATE'
                        ? 'bg-amber-950/25 border-amber-500/35'
                        : 'bg-emerald-950/20 border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-mono flex items-center gap-1.5 font-semibold">
                        {telemetry.cloyingRisk === 'LOW' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-amber-400" />
                        )}
                        Heat Guard · {telemetry.cloyingRisk}
                      </span>
                      <span className="text-xs font-mono text-cyan-300 tabular-nums">
                        Tension {telemetry.tensionScore}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {telemetry.cloyingMessage}
                    </p>
                  </div>
                </div>

                {/* Center Column: 3D Stage & 14-Hour Curve */}
                <div className="lg:col-span-5 space-y-4">
                  <BottleStudioStage anchor={anchor} topLift={topLift} telemetry={telemetry} />

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <span className="text-xs font-mono tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-sky-400" /> 14-Hour Decay &amp; Fusion Curve
                      </span>
                      <button
                        type="button"
                        onClick={() => navigateToTab('bodymap')}
                        className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                      >
                        Spray Zones ({telemetry.totalMlAtomized} ml) →
                      </button>
                    </div>
                    <LongevityCurveChart hourlyCurve={telemetry.hourlyCurve} />
                  </div>
                </div>

                {/* Right Column: 6-Axis Vectors & Note Progression */}
                <div className="lg:col-span-3 space-y-4">
                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4">
                    <h3 className="text-xs font-mono tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" /> 6-Axis Olfactory Vectors
                    </h3>

                    <div className="space-y-3">
                      {(
                        [
                          { key: 'freshGreen', label: 'Fresh / Green / Mint', color: 'bg-emerald-400' },
                          { key: 'citrusAquatic', label: 'Citrus / Fruit / Aqua', color: 'bg-sky-400' },
                          { key: 'woodyEarthy', label: 'Woody / Cedar / Vetiver', color: 'bg-teal-400' },
                          { key: 'spicyResinous', label: 'Spicy / Cardamom / Amber', color: 'bg-amber-400' },
                          { key: 'sweetGourmand', label: 'Sweet / Vanilla / Tonka', color: 'bg-orange-400' },
                          { key: 'leatherSmoky', label: 'Leather / Smoky / Oud', color: 'bg-purple-400' },
                        ] as const
                      ).map((axis) => {
                        const val = telemetry.combinedVectors[axis.key];
                        return (
                          <div key={axis.key}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-slate-300">{axis.label}</span>
                              <span className="font-mono text-slate-400 tabular-nums">
                                {val}/10
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-200 ${axis.color}`}
                                style={{ width: `${val * 10}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 space-y-3">
                    <h3 className="text-xs font-mono tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-emerald-400" /> Note Progression
                    </h3>

                    <div>
                      <div className="text-[11px] font-mono text-emerald-400 mb-0.5">
                        Opening Lift
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {topLift.notes.top.join(', ')}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5">
                      <div className="text-[11px] font-mono text-sky-400 mb-0.5">Heart Bridge</div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {[...topLift.notes.heart.slice(0, 2), ...anchor.notes.heart.slice(0, 2)].join(
                          ', '
                        )}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-2.5">
                      <div className="text-[11px] font-mono text-amber-400 mb-0.5">
                        Anchor Drydown
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {anchor.notes.base.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SPRAY ZONES */}
          {activeTab === 'bodymap' && (
            <AnatomicalBodyMap
              sprayZones={sprayZones}
              setSprayZones={setSprayZones}
              anchor={anchor}
              topLift={topLift}
              telemetry={telemetry}
            />
          )}

          {/* TAB 3: COLLECTION & MACERATION */}
          {activeTab === 'vault' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'ALL', label: `Global Catalog (${fragrances.length})` },
                      { id: 'COLLECTION', label: `Optional Saved Shelf (${userCollection.length})` },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setVaultTab(st.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-mono transition cursor-pointer whitespace-nowrap tabular-nums ${
                        vaultTab === st.id
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-slate-950/70 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by house"
                    value={houseFilter}
                    onChange={(e) => setHouseFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="ALL">All Houses</option>
                    <option value="Afnan">Afnan</option>
                    <option value="Mykonos">Mykonos</option>
                    <option value="House of Thêom">House of Thêom</option>
                    <option value="Jean Paul Gaultier">Jean Paul Gaultier</option>
                    <option value="Lattafa">Lattafa</option>
                    <option value="DESIGNER_HOUSE">Hugo Boss / Coach / La Rive / Lagerfeld</option>
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search notes, houses, profiles..."
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Bottle
                  </button>
                </div>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddCustomBottle}
                  className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="House"
                    value={newBottle.house}
                    onChange={(e) => setNewBottle({ ...newBottle, house: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Fragrance Name"
                    value={newBottle.name}
                    onChange={(e) => setNewBottle({ ...newBottle, name: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <select
                    aria-label="Save to shelf option"
                    value={newBottle.inUserCollection ? 'YES' : 'NO'}
                    onChange={(e) =>
                      setNewBottle({ ...newBottle, inUserCollection: e.target.value === 'YES' })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="YES">Save to My Shelf</option>
                    <option value="NO">Catalog Only</option>
                  </select>
                  <select
                    aria-label="Concentration"
                    value={newBottle.concentration}
                    onChange={(e) =>
                      setNewBottle({
                        ...newBottle,
                        concentration: e.target.value as ConcentrationType,
                      })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="EDT">EDT</option>
                    <option value="EDP">EDP</option>
                    <option value="Extrait">Extrait</option>
                    <option value="Oil">Oil</option>
                  </select>
                  <select
                    aria-label="Layering Role"
                    value={newBottle.role}
                    onChange={(e) =>
                      setNewBottle({ ...newBottle, role: e.target.value as LayeringRole })
                    }
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="TOP_LIFT">Top-Lift</option>
                    <option value="ANCHOR">Base Anchor</option>
                    <option value="BRIDGE">Bridge</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Key Accords / Notes"
                    value={newBottle.inspiredBy}
                    onChange={(e) => setNewBottle({ ...newBottle, inspiredBy: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg px-4 py-2 text-xs cursor-pointer whitespace-nowrap"
                  >
                    Save Bottle
                  </button>
                </form>
              )}

              {filteredVaultFragrances.length === 0 ? (
                <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-8 text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    No bottles match your current filter or optional shelf yet. Toggle any catalog
                    bottle onto your shelf or add a custom bottle.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setVaultTab('ALL');
                      setHouseFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-xs font-mono text-cyan-300 cursor-pointer"
                  >
                    Show Full Catalog
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredVaultFragrances.map((item) => {
                    const macPct = Math.min(
                      100,
                      Math.round((item.macerationDays / item.macerationTargetDays) * 100)
                    );
                    const roleColor =
                      item.role === 'ANCHOR'
                        ? 'text-amber-300'
                        : item.role === 'TOP_LIFT'
                        ? 'text-emerald-300'
                        : 'text-sky-300';
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col justify-between hover:border-slate-700 transition"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div>
                              <div className="text-xs font-mono text-slate-400">{item.house}</div>
                              <h3 className="text-base font-semibold text-white">{item.name}</h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleCollectionStatus(item.id)}
                              className={`px-3 py-1 rounded-lg text-[11px] font-mono border transition cursor-pointer whitespace-nowrap shrink-0 ${
                                item.inUserCollection
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                              }`}
                            >
                              {item.inUserCollection ? 'Saved' : '+ Save'}
                            </button>
                          </div>

                          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-3">
                            <span className={roleColor}>{item.role.replace('_', ' ')}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.concentration}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">Skin {item.skinChemistryScore}/10</span>
                          </div>

                          <p className="text-xs text-slate-300 py-2.5 border-y border-slate-800/80 mb-3">
                            {item.inspiredBy}
                          </p>

                          <div className="text-[11px] text-slate-400 mb-4 leading-relaxed">
                            {[...item.notes.top.slice(0, 3), ...item.notes.base.slice(0, 2)].join(
                              ' · '
                            )}
                          </div>

                          <div className="mb-4">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5 tabular-nums">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-400" /> Maceration ·{' '}
                                {item.macerationDays}d / {item.macerationTargetDays}d
                              </span>
                              <span>{macPct}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                                style={{ width: `${macPct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => incrementMaceration(item.id, 15)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-200 cursor-pointer whitespace-nowrap tabular-nums"
                          >
                            +15d
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAnchorId(item.id);
                                setActivePresetId('custom');
                                navigateToTab('studio');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-mono text-amber-300 cursor-pointer whitespace-nowrap"
                            >
                              Anchor
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTopLiftId(item.id);
                                setActivePresetId('custom');
                                navigateToTab('studio');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 cursor-pointer whitespace-nowrap"
                            >
                              Top-Lift
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: NICHE PROFILES */}
          {activeTab === 'niche' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5">
                <span className="text-xs font-mono text-amber-400">
                  Olfactory Style Inspiration
                </span>
                <h2 className="font-display text-xl font-bold text-white mt-1">
                  Niche Contrast Profiles: PDM, Creed, Nishane &amp; Maison Crivelli
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Structural layering blueprints inspired by distinct niche balance philosophies—use
                  any compatible bottles from the catalog or your own shelf.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {NICHE_HOUSES_MATRIX.map((niche) => {
                  const samplePreset = LAYERING_PRESETS.find((p) => p.id === niche.sampleRecipeId);
                  const extraitPreset = LAYERING_PRESETS.find(
                    (p) => p.id === niche.extraitRecipeId
                  );
                  return (
                    <div
                      key={niche.id}
                      className="rounded-2xl bg-[#0D1322]/90 border border-slate-800/90 p-5 flex flex-col justify-between space-y-4"
                    >
                      <div>
                        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
                          <Crown className="w-4 h-4 text-amber-400" />
                          <span>{niche.house}</span>
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed mb-4">
                          {niche.dnaSignature}
                        </p>

                        <div className="py-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-mono text-cyan-400 font-semibold mb-0.5">
                              Balanced Everyday Layering
                            </div>
                            <div className="text-xs font-medium text-white">
                              {niche.sampleRecipeLabel}
                            </div>
                          </div>
                          {samplePreset && (
                            <button
                              type="button"
                              onClick={() => applyPreset(samplePreset, true)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/40 text-[11px] font-mono text-cyan-300 shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              Load →
                            </button>
                          )}
                        </div>

                        <div className="py-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-mono text-amber-400 font-semibold mb-0.5">
                              High-Density / Extrait Pairing
                            </div>
                            <div className="text-xs font-medium text-white">
                              {niche.extraitRecipeLabel}
                            </div>
                          </div>
                          {extraitPreset && (
                            <button
                              type="button"
                              onClick={() => applyPreset(extraitPreset, true)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-500/40 text-[11px] font-mono text-amber-300 shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              Load →
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-400">
                        <span>
                          <strong className="font-mono text-emerald-400 mr-1">Rule ·</strong>
                          {niche.contrastRule}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: SCHEMA & EXPORT */}
          {activeTab === 'blueprint' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-[11px] font-mono text-cyan-400">Data Structure</span>
                    <h3 className="text-base font-semibold text-white">TypeScript Schema</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(STORAGE_KEY);
                      setFragrances(INITIAL_FRAGRANCES);
                      setSprayZones(INITIAL_SPRAY_ZONES);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
                <pre className="flex-1 bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
                  {TYPESCRIPT_BLUEPRINT}
                </pre>
              </div>

              <div className="lg:col-span-6 rounded-2xl bg-[#0D1322]/90 border border-slate-800/80 p-5 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[11px] font-mono text-emerald-400">Portable State</span>
                    <h3 className="text-base font-semibold text-white">JSON Export</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyBlueprint}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-white cursor-pointer whitespace-nowrap"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedCode ? 'Copied' : 'Copy JSON'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-xs font-mono text-cyan-300 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" /> Download .json
                    </button>
                  </div>
                </div>
                <pre className="flex-1 max-h-[540px] bg-slate-950 border border-slate-800/90 rounded-xl p-4 text-[11px] font-mono text-emerald-300/90 overflow-auto leading-relaxed">
                  {exportPayload}
                </pre>
              </div>
            </div>
          )}
        </main>
      )}

      <OfflineIndicator />
    </div>
  );
}
