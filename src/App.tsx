import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { buildUnifiedDatabase } from './data/scentlabCatalog';
import {
  CustomLabelStyle,
  Fragrance,
  LayeringTierResult,
  MoodboardBackdropKey,
  SensoryMoodboardTag,
  SkinChemistryProfile,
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
import { ScentLabPrimaryButton } from './components/showcase/MotionPrimitives';
import { MiddleEastLayeringStudio } from './components/MiddleEastLayeringStudio';
import { HouseHeritageArchive } from './components/HouseHeritageArchive';
import { StyleTargetsView } from './components/StyleTargetsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { LayeringRole } from './data/middleEastLayeringSystem';
import {
  DEFAULT_SKIN_CHEMISTRY_PROFILE,
  evaluateMacerationMaturity,
} from './data/olfactoryEngineering';

type AppTab =
  | 'layering4d'
  | 'targets'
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
const PURCHASE_DATES_KEY = 'scentlab_purchase_dates_v1';
const SKIN_CHEMISTRY_KEY = 'scentlab_skin_chemistry_v1';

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

  const [purchaseDates, setPurchaseDates] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(PURCHASE_DATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return {};
  });

  const [skinChemistryProfile, setSkinChemistryProfile] = useState<SkinChemistryProfile>(() => {
    try {
      const raw = localStorage.getItem(SKIN_CHEMISTRY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.familyRetention) {
          return parsed;
        }
      }
    } catch {
      // Negeer leesfouten
    }
    return DEFAULT_SKIN_CHEMISTRY_PROFILE;
  });

  const allBottles = useMemo(() => {
    const combined = [...customBottles, ...baseDb.catalog];
    return combined.map((b) => {
      const owned = b.id in ownedOverrides ? ownedOverrides[b.id] : b.owned;
      const sensoryMetadata = b.sensoryMetadata ?? sensoryTagOverrides[b.id];
      const loggedSprayDate = macerationDates[b.id];
      const loggedPurchaseDate = purchaseDates[b.id] || b.purchaseDate;
      const maturity = loggedSprayDate
        ? evaluateMacerationMaturity(b, loggedSprayDate, null, loggedPurchaseDate || null)
        : null;
      return {
        ...b,
        owned,
        ...(sensoryMetadata ? { sensoryMetadata } : {}),
        ...(loggedPurchaseDate ? { purchaseDate: loggedPurchaseDate } : {}),
        ...(loggedSprayDate ? { macerationFirstSprayDate: loggedSprayDate } : {}),
        ...(maturity ? { macerationRichness: maturity.liquidRichnessFactor } : {}),
      };
    });
  }, [
    customBottles,
    baseDb.catalog,
    ownedOverrides,
    sensoryTagOverrides,
    macerationDates,
    purchaseDates,
  ]);

  const partnerLookup = useMemo(() => {
    const map: Record<string, Fragrance> = { ...baseDb.partnerLookup };
    for (const b of allBottles) {
      map[b.id] = b;
    }
    return map;
  }, [baseDb.partnerLookup, allBottles]);

  const [activeTab, setActiveTab] = useState<AppTab>('layering4d');
  const [selectedId, setSelectedId] = useState<string>('fa-liquid-brun');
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
    baseSprays?: number;
    topSprays?: number;
    targetLabel?: string;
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
    try {
      localStorage.setItem(PURCHASE_DATES_KEY, JSON.stringify(purchaseDates));
    } catch {
      // Negeer opslagfouten
    }
  }, [purchaseDates]);

  useEffect(() => {
    try {
      localStorage.setItem(SKIN_CHEMISTRY_KEY, JSON.stringify(skinChemistryProfile));
    } catch {
      // Negeer opslagfouten
    }
  }, [skinChemistryProfile]);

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
    showToast(
      style === 'laser_etched'
        ? 'Laser-geëtste glastypografie geactiveerd in 3D.'
        : 'Vintage flessenetiket bijgewerkt in 3D.'
    );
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
          ? `Eerste spraydatum (${isoDate}) gelogd voor ${target.name}.`
          : `Maceratiedatum gewist voor ${target.name}.`
      );
    }
  };

  const handleSetPurchaseDate = (bottleId: string, isoDate: string | null) => {
    setPurchaseDates((prev) => {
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
          ? `Aankoopdatum (${isoDate}) opgeslagen voor ${target.name}.`
          : `Aankoopdatum gewist voor ${target.name}.`
      );
    }
  };

  const handleResetCustom = () => {
    setCustomBottles([]);
    setOwnedOverrides({});
    setSensoryTagOverrides({});
    setMacerationDates({});
    setPurchaseDates({});
    setSkinChemistryProfile(DEFAULT_SKIN_CHEMISTRY_PROFILE);
    setSelectedId(baseDb.catalog[0]?.id || '');
    setActivePairing(null);
    showToast('Standaardcollectie en profielen hersteld.');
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
    { key: 'layering4d', label: 'Layering Studio' },
    { key: 'targets', label: 'Style Targets' },
    { key: 'heritage', label: 'House Archive' },
    { key: 'lab', label: 'Bottle Studio' },
    { key: 'tester', label: 'Combi Tester' },
  ];

  const isMidnightNavyTab =
    activeTab === 'layering4d' ||
    activeTab === 'targets' ||
    activeTab === 'heritage';

  return (
    <div
      className={`min-h-screen flex flex-col text-[#D7E2EA] selection:bg-[#BBCCD7]/25 selection:text-white ${
        isMidnightNavyTab ? 'bg-[#080C16]' : 'bg-[#0C0C0C]'
      }`}
      style={{ overflowX: 'clip' }}
    >
      {/* Top Navbar (3-zone 1-row contract) */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          isMidnightNavyTab
            ? 'border-white/10 bg-[#080C16]/92'
            : 'border-[#D7E2EA]/12 bg-[#0C0C0C]/95'
        }`}
      >
        <div className="max-w-[1620px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#layering"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('layering4d');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="hero-heading font-kanit text-lg sm:text-xl font-black uppercase tracking-tight whitespace-nowrap shrink-0"
          >
            SCENTLAB
          </a>

          <nav className="flex items-center gap-4 sm:gap-7 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden text-xs sm:text-sm font-medium tracking-wide">
            {navItems.map((item) => {
              const active =
                activeTab === item.key ||
                (item.key === 'lab' &&
                  (activeTab === 'showcase' ||
                    activeTab === 'quiz' ||
                    activeTab === 'matrix' ||
                    activeTab === 'concentration'));
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.key);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`py-1.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-white border-[#D4AF37]'
                      : 'text-[#9FB2C9] border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <ScentLabPrimaryButton
              label="Nieuwe Fles"
              icon={<Plus className="w-3.5 h-3.5 shrink-0" />}
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'layering4d' && (
          <MiddleEastLayeringStudio
            bottles={allBottles}
            externalPairRequest={layerPairRequest}
            firstSprayDates={macerationDates}
            purchaseDates={purchaseDates}
            skinProfile={skinChemistryProfile}
            onSetFirstSprayDate={handleSetFirstSprayDate}
            onSetPurchaseDate={handleSetPurchaseDate}
            onUpdateSkinProfile={setSkinChemistryProfile}
            onOpenTargets={() => {
              setActiveTab('targets');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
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

        {activeTab === 'targets' && (
          <StyleTargetsView
            bottles={allBottles}
            skinProfile={skinChemistryProfile}
            onApplyStyleRecipe={(params) => {
              setLayerPairRequest({
                baseId: params.baseId,
                topId: params.topId,
                baseSprays: params.baseSprays,
                topSprays: params.topSprays,
                targetLabel: params.targetLabel,
                nonce: Date.now(),
              });
              setActiveTab('layering4d');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast(`Stijlrecept "${params.targetLabel}" geladen in Layering Studio.`);
            }}
            onOpenBottleInLab={(bottleId) => {
              handleSelectBottle(bottleId);
              setActiveTab('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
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
                showToast(`${target.house} ${target.name} geladen in Layering Studio.`);
              }
            }}
          />
        )}

        {activeTab === 'showcase' && (
          <StudioShowcaseView
            bottles={allBottles}
            partnerLookup={partnerLookup}
            firstSprayDates={macerationDates}
            onSetFirstSprayDate={handleSetFirstSprayDate}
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
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#D7E2EA]/15">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#BBCCD7]/70">
                  Spatial Olfactory Workspace · {catalogCount} flessen in vitrine
                </p>
                <h1 className="hero-heading font-kanit font-black uppercase tracking-tight leading-none text-3xl sm:text-5xl mt-1">
                  Bottle Studio &amp; 3D Lab
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('showcase')}
                  className="px-3 py-1 rounded-full border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]/80 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
                >
                  Studio Showcase
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('quiz')}
                  className="px-3 py-1 rounded-full border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]/80 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
                >
                  Discovery Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('matrix')}
                  className="px-3 py-1 rounded-full border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]/80 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
                >
                  Excel Matrix
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('concentration')}
                  className="px-3 py-1 rounded-full border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]/80 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
                >
                  Concentratie
                </button>
                <div className="text-xs sm:text-sm text-[#D7E2EA]/75 flex items-center gap-2 flex-wrap ml-1">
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
            </div>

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

      <OfflineIndicator />

      {toastMsg && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-full bg-[#0D1322]/95 border border-[#D4AF37]/40 text-xs font-mono text-[#D7E2EA] shadow-2xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
