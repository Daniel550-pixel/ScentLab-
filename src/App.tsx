import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { buildUnifiedDatabase } from './data/scentlabCatalog';
import {
  CustomLabelStyle,
  Fragrance,
  LayeringTierResult,
  MoodboardBackdropKey,
  SensoryMoodboardTag,
} from './types/fragrance';
import { BottleStage3D } from './components/BottleStage3D';
import { MoodboardPanel } from './components/MoodboardPanel';
import { CatalogSidebar } from './components/CatalogSidebar';
import { LayeringMatrixPanel } from './components/LayeringMatrixPanel';
import { CombiTesterView } from './components/CombiTesterView';
import { ExcelMatrixAndGuideView } from './components/ExcelMatrixAndGuideView';
import { AddBottleModal } from './components/AddBottleModal';
import { ScentJournal } from './components/ScentJournal';
import { ScentDiscoveryQuiz } from './components/ScentDiscoveryQuiz';
import { SensoryMoodboard } from './components/SensoryMoodboard';
import { StudioShowcaseView } from './components/StudioShowcaseView';
import { MiddleEastLayeringStudio } from './components/MiddleEastLayeringStudio';
import { HouseHeritageArchive } from './components/HouseHeritageArchive';
import { LayeringRole } from './data/middleEastLayeringSystem';
import { evaluateMacerationMaturity } from './data/olfactoryEngineering';

type AppTab =
  | 'layering4d'
  | 'heritage'
  | 'showcase'
  | 'lab'
  | 'quiz'
  | 'matrix'
  | 'tester'
  | 'concentration';

const CUSTOM_BOTTLES_KEY = 'scentlab_custom_bottles_v2';
const OWNED_MAP_KEY = 'scentlab_owned_map_v2';
const SENSORY_TAGS_KEY = 'scentlab_sensory_tags_v1';
const MACERATION_DATES_KEY = 'scentlab_maceration_dates_v1';

export default function App() {
  const baseDb = useMemo(() => buildUnifiedDatabase(), []);

  const [customBottles, setCustomBottles] = useState<Fragrance[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BOTTLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return [];
  });

  const [ownedOverrides, setOwnedOverrides] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(OWNED_MAP_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return {};
  });

  const [sensoryTagOverrides, setSensoryTagOverrides] = useState<
    Record<string, SensoryMoodboardTag>
  >(() => {
    try {
      const raw = localStorage.getItem(SENSORY_TAGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return {};
  });

  const [macerationDates, setMacerationDates] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(MACERATION_DATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return {};
  });

  const allBottles = useMemo(() => {
    const combined = [...customBottles, ...baseDb.catalog];
    return combined.map((b) => {
      const owned = b.id in ownedOverrides ? ownedOverrides[b.id] : b.owned;
      const sensoryMetadata = b.sensoryMetadata ?? sensoryTagOverrides[b.id];
      const loggedSprayDate = macerationDates[b.id];
      const maturity = loggedSprayDate
        ? evaluateMacerationMaturity(b, loggedSprayDate)
        : null;
      return {
        ...b,
        owned,
        ...(sensoryMetadata ? { sensoryMetadata } : {}),
        ...(loggedSprayDate ? { macerationFirstSprayDate: loggedSprayDate } : {}),
        ...(maturity ? { macerationRichness: maturity.liquidRichnessFactor } : {}),
      };
    });
  }, [customBottles, baseDb.catalog, ownedOverrides, sensoryTagOverrides, macerationDates]);

  const partnerLookup = useMemo(() => {
    const map: Record<string, Fragrance> = { ...baseDb.partnerLookup };
    for (const b of allBottles) {
      map[b.id] = b;
    }
    return map;
  }, [baseDb.partnerLookup, allBottles]);

  const [activeTab, setActiveTab] = useState<AppTab>('layering4d');
  const [selectedId, setSelectedId] = useState<string>(
    'fa-liquid-brun'
  );
  const [activePairing, setActivePairing] = useState<LayeringTierResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('Alle');
  const [concFilter, setConcFilter] = useState('Alle');
  const [provenanceFilter, setProvenanceFilter] = useState('Alle');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [moodboardBackdropKey, setMoodboardBackdropKey] =
    useState<MoodboardBackdropKey>('fresh_citrus');
  const [showBackdropIn3D, setShowBackdropIn3D] = useState(false);
  const [layerPairRequest, setLayerPairRequest] = useState<{
    baseId?: string;
    topId?: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_BOTTLES_KEY, JSON.stringify(customBottles));
    } catch {
      // Negeer opslagfouten
    }
  }, [customBottles]);

  useEffect(() => {
    try {
      localStorage.setItem(OWNED_MAP_KEY, JSON.stringify(ownedOverrides));
    } catch {
      // Negeer opslagfouten
    }
  }, [ownedOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(SENSORY_TAGS_KEY, JSON.stringify(sensoryTagOverrides));
    } catch {
      // Negeer opslagfouten
    }
  }, [sensoryTagOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(MACERATION_DATES_KEY, JSON.stringify(macerationDates));
    } catch {
      // Negeer opslagfouten
    }
  }, [macerationDates]);

  useEffect(() => {
    if (baseDb.validationIssues.length > 0) {
      console.warn('Database validatie-meldingen:', baseDb.validationIssues);
    }
  }, [baseDb.validationIssues]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const selectedBottle =
    allBottles.find((b) => b.id === selectedId) || allBottles[0];

  const handleSelectBottle = (id: string) => {
    setSelectedId(id);
    setActivePairing(null);
  };

  const handleToggleOwned = (id: string) => {
    const target = allBottles.find((b) => b.id === id);
    if (!target) return;
    const nextVal = !target.owned;
    setOwnedOverrides((prev) => ({ ...prev, [id]: nextVal }));
    showToast(
      nextVal
        ? `${target.house} ${target.name} toegevoegd aan collectie.`
        : `${target.house} ${target.name} verwijderd uit collectie.`
    );
  };

  const handleAddBottle = (newBottle: Fragrance) => {
    setCustomBottles((prev) => [newBottle, ...prev]);
    setSelectedId(newBottle.id);
    setActivePairing(null);
    setActiveTab('lab');
    showToast(`${newBottle.house} ${newBottle.name} toegevoegd en in 3D geladen.`);
  };

  const handleUpdateCustomLabelStyle = (id: string, style: CustomLabelStyle) => {
    setCustomBottles((prev) =>
      prev.map((b) => (b.id === id ? { ...b, customLabelStyle: style } : b))
    );
    showToast('Vintage flessenetiket bijgewerkt in 3D.');
  };

  const handleSaveSensoryTag = (id: string, tag: SensoryMoodboardTag) => {
    const isCustom = customBottles.some((b) => b.id === id);
    if (isCustom) {
      setCustomBottles((prev) =>
        prev.map((b) => (b.id === id ? { ...b, sensoryMetadata: tag } : b))
      );
      showToast('Visuele vibe opgeslagen op eigen fles in localStorage.');
    } else {
      setSensoryTagOverrides((prev) => ({ ...prev, [id]: tag }));
      showToast('Visuele metadatatag opgeslagen in localStorage.');
    }
  };

  const handleClearSensoryTag = (id: string) => {
    setCustomBottles((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const { sensoryMetadata: _removed, ...rest } = b;
        return rest;
      })
    );
    setSensoryTagOverrides((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    showToast('Visuele metadatatag gewist.');
  };

  const handleSetFirstSprayDate = (bottleId: string, isoDate: string | null) => {
    setMacerationDates((prev) => {
      const next = { ...prev };
      if (!isoDate) {
        delete next[bottleId];
      } else {
        next[bottleId] = isoDate;
      }
      return next;
    });
    const target = allBottles.find((b) => b.id === bottleId);
    if (target) {
      showToast(
        isoDate
          ? `Eerste spraydatum (${isoDate}) gelogd voor ${target.name}; 3D vloeistof bijgewerkt.`
          : `Maceratiedatum gewist voor ${target.name}.`
      );
    }
  };

  const handleResetCustom = () => {
    setCustomBottles([]);
    setOwnedOverrides({});
    setSensoryTagOverrides({});
    setMacerationDates({});
    setSelectedId(baseDb.catalog[0]?.id || '');
    setActivePairing(null);
    showToast('Standaardcollectie en Excel-database hersteld.');
  };

  const handleExportCSV = () => {
    const headers = [
      'Huis',
      'Parfum',
      'Segment',
      'Concentratie',
      'Zwaarte',
      'Temperatuur',
      'Noten',
      'Seizoen',
      'Bron',
      'In_Collectie',
    ];
    const rows = allBottles
      .filter((b) => !b.isPartnerOnly)
      .map((f) =>
        [
          `"${f.house.replace(/"/g, '""')}"`,
          `"${f.name.replace(/"/g, '""')}"`,
          `"${f.segment}"`,
          `"${f.concentration}"`,
          f.heaviness !== null ? f.heaviness : 'Onbekend',
          `"${f.temp}"`,
          `"${f.notes.length ? f.notes.join(', ') : 'Onbekend'}"`,
          `"${f.season || f.matrixSeason || 'Onbekend'}"`,
          `"${f.provenance}"`,
          f.owned ? 'Ja' : 'Nee',
        ].join(';')
      );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SCENTLAB_Parfum_Database.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Catalogus geëxporteerd als CSV.');
  };

  const catalogCount = useMemo(
    () => allBottles.filter((b) => !b.isPartnerOnly).length,
    [allBottles]
  );

  const navItems: { key: AppTab; label: string }[] = [
    { key: 'layering4d', label: '4D Layering' },
    { key: 'heritage', label: 'House & Heritage' },
    { key: 'showcase', label: 'Studio' },
    { key: 'lab', label: '3D Lab' },
    { key: 'quiz', label: 'Discovery Quiz' },
    { key: 'matrix', label: 'Excel Matrix' },
    { key: 'tester', label: 'Combi Tester' },
    { key: 'concentration', label: 'Concentratie' },
  ];

  const isMidnightNavyTab = activeTab === 'layering4d' || activeTab === 'heritage';

  return (
    <div
      className={`min-h-screen flex flex-col text-[#D7E2EA] font-kanit selection:bg-[#BBCCD7]/25 selection:text-white ${
        isMidnightNavyTab ? 'bg-[#051326]' : 'bg-[#0C0C0C]'
      }`}
      style={{ overflowX: 'clip' }}
    >
      {/* Top 3-Zone Editorial Studio Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          isMidnightNavyTab
            ? 'border-white/12 bg-[#051326]/92'
            : 'border-[#D7E2EA]/15 bg-[#0C0C0C]/95'
        }`}
      >
        <div className="max-w-[1560px] mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-8">
          <a
            href="#layering4d"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('layering4d');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="hero-heading font-kanit text-xl sm:text-2xl font-black uppercase tracking-tight whitespace-nowrap shrink-0"
          >
            SCENTLAB
          </a>

          <nav className="flex items-center gap-4 sm:gap-7 overflow-x-auto text-xs sm:text-sm font-medium uppercase tracking-wider">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.key
                    ? 'text-[#D7E2EA] border-[#D7E2EA]'
                    : 'border-transparent text-[#D7E2EA]/55 hover:text-[#D7E2EA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="studio-cta-pill rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-wider transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nieuwe Fles</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'layering4d' && (
          <MiddleEastLayeringStudio
            bottles={allBottles}
            externalPairRequest={layerPairRequest}
            firstSprayDates={macerationDates}
            onSetFirstSprayDate={handleSetFirstSprayDate}
            onOpenHeritage={() => {
              setActiveTab('heritage');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBottleInLab={(bottleId) => {
              handleSelectBottle(bottleId);
              setActiveTab('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNotify={showToast}
          />
        )}

        {activeTab === 'heritage' && (
          <HouseHeritageArchive
            bottles={allBottles}
            onOpenBottleInLab={(bottleId) => {
              handleSelectBottle(bottleId);
              setActiveTab('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLoadIntoLayering={(bottleId: string, role: LayeringRole) => {
              setLayerPairRequest({
                baseId: role === 'base_anchor' ? bottleId : undefined,
                topId: role === 'top_lift' ? bottleId : undefined,
                nonce: Date.now(),
              });
              setActiveTab('layering4d');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              const target = allBottles.find((b) => b.id === bottleId);
              if (target) {
                showToast(`${target.house} ${target.name} geladen in 4D Layering.`);
              }
            }}
          />
        )}

        {activeTab === 'showcase' && (
          <StudioShowcaseView
            bottles={allBottles}
            partnerLookup={partnerLookup}
            onOpenBottleInLab={(bottleId) => {
              handleSelectBottle(bottleId);
              setActiveTab('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCombinationInLab={(baseId, pairing) => {
              setSelectedId(baseId);
              setActivePairing(pairing);
              setActiveTab('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast(
                `Signatuur geladen: ${pairing.tier} — ${pairing.partner.house} ${pairing.partner.name}`
              );
            }}
            onNavigateTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'lab' && selectedBottle && (
          <div className="max-w-[1560px] w-full mx-auto px-4 sm:px-8 py-6 flex flex-col gap-5">
            {/* Editorial Studio Banner for 3D Laboratorium */}
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#D7E2EA]/15">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/70">
                  Spatial Olfactory Workspace · {catalogCount} flessen in vitrine
                </p>
                <h1 className="hero-heading font-black uppercase tracking-tight leading-none text-3xl sm:text-5xl mt-1">
                  3D Laboratorium
                </h1>
              </div>
              <div className="text-xs sm:text-sm text-[#D7E2EA]/75 flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[#BBCCD7]">{selectedBottle.house}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#D7E2EA]">{selectedBottle.name}</span>
                {activePairing && (
                  <>
                    <span aria-hidden="true">×</span>
                    <span className="text-white font-semibold">
                      {activePairing.partner.name} ({activePairing.tier})
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Full-Width 3D Perfume Line Carousel, Inspector & Boutique Stage */}
            <BottleStage3D
              bottle={selectedBottle}
              activePairing={activePairing}
              allBottles={allBottles}
              onSelectBottle={handleSelectBottle}
              onToggleOwned={handleToggleOwned}
              moodboardBackdropKey={moodboardBackdropKey}
              showBackdropIn3D={showBackdropIn3D}
              onToggleMoodboardBackdrop={() => setShowBackdropIn3D((prev) => !prev)}
              onUpdateCustomLabelStyle={handleUpdateCustomLabelStyle}
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left Column (7 cols): Boutique Vitrine + Geur-Moodboard + Sensory Moodboard */}
              <div className="xl:col-span-7 flex flex-col gap-5">
                <CatalogSidebar
                  bottles={allBottles}
                  selectedId={selectedBottle.id}
                  onSelectBottle={handleSelectBottle}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  segmentFilter={segmentFilter}
                  onSegmentFilterChange={setSegmentFilter}
                  concFilter={concFilter}
                  onConcFilterChange={setConcFilter}
                  provenanceFilter={provenanceFilter}
                  onProvenanceFilterChange={setProvenanceFilter}
                  onExportCSV={handleExportCSV}
                  onResetCustom={handleResetCustom}
                />

                <MoodboardPanel
                  bottle={selectedBottle}
                  activePairing={activePairing}
                  activeBackdropKey={moodboardBackdropKey}
                  onBackdropChange={setMoodboardBackdropKey}
                  showBackdropIn3D={showBackdropIn3D}
                  onToggleBackdropIn3D={() => setShowBackdropIn3D((prev) => !prev)}
                />

                <SensoryMoodboard
                  bottle={selectedBottle}
                  onSaveSensoryTag={handleSaveSensoryTag}
                  onClearSensoryTag={handleClearSensoryTag}
                />
              </div>

              {/* Right Column (5 cols): Selected Dossier HUD, 4-Tier Layering Matrix, Spray Protocol, AI Analysis & Scent Journal */}
              <div className="xl:col-span-5 flex flex-col gap-5">
                <LayeringMatrixPanel
                  bottle={selectedBottle}
                  allBottles={allBottles}
                  partnerLookup={partnerLookup}
                  activePairing={activePairing}
                  onSelectPairing={(tier) => {
                    setActivePairing(tier);
                    if (tier) {
                      showToast(`Combi geladen: ${tier.tier} — ${tier.partner.name}`);
                    }
                  }}
                  onToggleOwned={handleToggleOwned}
                  onSelectBottle={handleSelectBottle}
                />

                <ScentJournal
                  bottle={selectedBottle}
                  activePairing={activePairing}
                  onSelectBottle={handleSelectBottle}
                  onNotify={showToast}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <ScentDiscoveryQuiz
            bottles={allBottles}
            partnerLookup={partnerLookup}
            onApplyRecommendation={(baseId, pairing) => {
              setSelectedId(baseId);
              setActivePairing(pairing);
              setActiveTab('lab');
              showToast(
                `Aanbeveling geladen: ${pairing.tier} — ${pairing.partner.house} ${pairing.partner.name}`
              );
            }}
            onInspectBottleIn3D={(baseId) => {
              handleSelectBottle(baseId);
              setActiveTab('lab');
            }}
          />
        )}

        {activeTab === 'matrix' && (
          <ExcelMatrixAndGuideView
            mode="matrix"
            onOpenBottleInLab={(id) => {
              handleSelectBottle(id);
              setActiveTab('lab');
            }}
          />
        )}

        {activeTab === 'tester' && selectedBottle && (
          <CombiTesterView
            bottles={allBottles}
            initialBottleId={selectedBottle.id}
            onInspectIn3D={(id) => {
              handleSelectBottle(id);
              setActiveTab('lab');
            }}
          />
        )}

        {activeTab === 'concentration' && (
          <ExcelMatrixAndGuideView
            mode="concentration"
            onOpenBottleInLab={(id) => {
              handleSelectBottle(id);
              setActiveTab('lab');
            }}
          />
        )}
      </main>

      <AddBottleModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddBottle={handleAddBottle}
      />

      {toastMsg && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-full bg-[#141414]/95 border border-[#D7E2EA]/40 text-xs font-mono text-[#D7E2EA] shadow-2xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
