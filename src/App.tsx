import { useEffect, useMemo, useState } from 'react';
import { createScentLabBackup, restoreScentLabBackup } from './utils/backup';
import { Plus } from 'lucide-react';
import { buildUnifiedDatabase } from './data/scentlabCatalog';
import {
  CustomLabelStyle,
  Fragrance,
  FragranceStatus,
  LayeringTierResult,
  MoodboardBackdropKey,
  SensoryMoodboardTag,
  SkinChemistryProfile,
  SprayZoneAllocation,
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
import { SchemaBlueprintView } from './components/SchemaBlueprintView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { LayeringRole } from './data/middleEastLayeringSystem';
import {
  DEFAULT_SKIN_CHEMISTRY_PROFILE,
  DEFAULT_SPRAY_ZONE_ALLOCATION,
  SPRAY_ZONES_META,
  evaluateMacerationMaturity,
} from './data/olfactoryEngineering';

type AppTab =
  | 'layering4d'
  | 'targets'
  | 'heritage'
  | 'lab'
  | 'schema'
  | 'showcase'
  | 'quiz'
  | 'matrix'
  | 'tester'
  | 'concentration';

const CUSTOM_BOTTLES_KEY = 'scentlab_custom_bottles_v2';
const OWNED_MAP_KEY = 'scentlab_owned_map_v2';
const STATUS_MAP_KEY = 'scentlab_status_map_v1';
const SENSORY_TAGS_KEY = 'scentlab_sensory_tags_v1';
const MACERATION_DATES_KEY = 'scentlab_maceration_dates_v1';
const MACERATION_DAYS_KEY = 'scentlab_maceration_days_v1';
const PURCHASE_DATES_KEY = 'scentlab_purchase_dates_v1';
const SKIN_CHEMISTRY_KEY = 'scentlab_skin_chemistry_v1';
const SPRAY_ZONES_KEY = 'scentlab_spray_zones_v1';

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

  const [statusOverrides, setStatusOverrides] = useState<Record<string, FragranceStatus>>(() => {
    try {
      const raw = localStorage.getItem(STATUS_MAP_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Negeer leesfouten
    }
    return {};
  });

  const [macerationDaysOverrides, setMacerationDaysOverrides] = useState<Record<string, number>>(
    () => {
      try {
        const raw = localStorage.getItem(MACERATION_DAYS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        // Negeer leesfouten
      }
      return {};
    }
  );

  const [zoneAllocation, setZoneAllocation] = useState<SprayZoneAllocation>(() => {
    try {
      const raw = localStorage.getItem(SPRAY_ZONES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && 'collarbone_l' in parsed) {
          const merged = { ...DEFAULT_SPRAY_ZONE_ALLOCATION };
          for (const z of SPRAY_ZONES_META) {
            const item = parsed[z.id];
            if (
              item &&
              typeof item.baseSprays === 'number' &&
              typeof item.topSprays === 'number'
            ) {
              merged[z.id] = {
                baseSprays: Math.max(0, Math.min(4, item.baseSprays)),
                topSprays: Math.max(0, Math.min(4, item.topSprays)),
              };
            }
          }
          return merged;
        }
      }
    } catch {
      // Negeer leesfouten
    }
    return DEFAULT_SPRAY_ZONE_ALLOCATION;
  });

  const [activeLayerPair, setActiveLayerPair] = useState<{ baseId: string; topId: string }>({
    baseId: 'afnan-rare-carbon',
    topId: 'jpg-paradise-garden',
  });

  const allBottles = useMemo(() => {
    const combined = [...customBottles, ...baseDb.catalog];
    return combined.map((b) => {
      const overriddenStatus = statusOverrides[b.id];
      const owned =
        overriddenStatus !== undefined
          ? overriddenStatus === 'OWNED' || overriddenStatus === 'TESTED_WIN'
          : b.id in ownedOverrides
          ? ownedOverrides[b.id]
          : b.owned;
      const status: FragranceStatus =
        overriddenStatus ?? b.status ?? (owned ? 'OWNED' : 'CATALOG');
      const sensoryMetadata = b.sensoryMetadata ?? sensoryTagOverrides[b.id];
      const loggedSprayDate = macerationDates[b.id];
      const loggedPurchaseDate = purchaseDates[b.id] || b.purchaseDate;
      const overrideDays = macerationDaysOverrides[b.id];
      const maturity =
        loggedSprayDate || typeof overrideDays === 'number'
          ? evaluateMacerationMaturity(
              b,
              loggedSprayDate,
              typeof overrideDays === 'number' && !loggedSprayDate ? overrideDays / 7 : null,
              loggedPurchaseDate || null
            )
          : null;
      const macerationDays =
        overrideDays ?? maturity?.daysElapsed ?? b.macerationDays ?? 0;
      return {
        ...b,
        owned,
        status,
        macerationDays,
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
    statusOverrides,
    sensoryTagOverrides,
    macerationDates,
    macerationDaysOverrides,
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
    try {
      localStorage.setItem(STATUS_MAP_KEY, JSON.stringify(statusOverrides));
    } catch {
      // Negeer opslagfouten
    }
  }, [statusOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(MACERATION_DAYS_KEY, JSON.stringify(macerationDaysOverrides));
    } catch {
      // Negeer opslagfouten
    }
  }, [macerationDaysOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(SPRAY_ZONES_KEY, JSON.stringify(zoneAllocation));
    } catch {
      // Negeer opslagfouten
    }
  }, [zoneAllocation]);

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

  const handleCycleBottleStatus = (id: string) => {
    const target = allBottles.find((b) => b.id === id);
    if (!target) return;
    const order: FragranceStatus[] = ['OWNED', 'TESTED_WIN', 'WISHLIST', 'CATALOG'];
    const current: FragranceStatus = target.status || (target.owned ? 'OWNED' : 'CATALOG');
    const nextStatus = order[(order.indexOf(current) + 1) % order.length];
    setStatusOverrides((prev) => ({ ...prev, [id]: nextStatus }));
    setOwnedOverrides((prev) => ({
      ...prev,
      [id]: nextStatus === 'OWNED' || nextStatus === 'TESTED_WIN',
    }));
    showToast(`${target.name}: status gewijzigd naar ${nextStatus.replace('_', ' ')}.`);
  };

  const handleIncrementMacerationDays = (id: string, deltaDays: number) => {
    const target = allBottles.find((b) => b.id === id);
    const current = macerationDaysOverrides[id] ?? target?.macerationDays ?? 0;
    const nextDays = Math.max(0, current + deltaDays);
    setMacerationDaysOverrides((prev) => ({ ...prev, [id]: nextDays }));
    if (target) {
      showToast(`${target.name}: maceratie op ${nextDays} dagen gezet.`);
    }
  };

  const handleResetCustom = () => {
    const confirmed = window.confirm(
      'Weet je zeker dat je de persoonlijke collectie, statussen, maceratiegegevens, huidprofiel en sprayzones wilt resetten? Deze actie kan niet ongedaan worden gemaakt.'
    );
    if (!confirmed) return;

    setCustomBottles([]);
    setOwnedOverrides({});
    setStatusOverrides({});
    setSensoryTagOverrides({});
    setMacerationDates({});
    setMacerationDaysOverrides({});
    setPurchaseDates({});
    setSkinChemistryProfile(DEFAULT_SKIN_CHEMISTRY_PROFILE);
    setZoneAllocation(DEFAULT_SPRAY_ZONE_ALLOCATION);
    setSelectedId(baseDb.catalog[0]?.id || '');
    setActivePairing(null);
    showToast('Standaardcollectie, statussen en profielen hersteld.');
  };

  const handleExportBackup = () => {
    try {
      const backup = createScentLabBackup(localStorage);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `SCENTLAB_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Volledige back-up gemaakt (${Object.keys(backup.storage).length} gegevensvelden).`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Back-up maken mislukt.');
    }
  };

  const handleImportBackup = () => {
    if (!window.confirm('Een import vervangt alle bestaande SCENTLAB-persoonsgegevens. Maak eerst een back-up. Doorgaan?')) {
      return;
    }
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      try {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error('Back-upbestand is groter dan 5 MB.');
        }
        const parsed: unknown = JSON.parse(await file.text());
        const count = restoreScentLabBackup(localStorage, parsed);
        showToast(`Back-up hersteld: ${count} gegevensvelden. SCENTLAB wordt vernieuwd.`);
        window.setTimeout(() => window.location.reload(), 700);
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Back-up importeren mislukt.');
      }
    };
    picker.click();
  };

  const handleExportCSV = () => {
    const csvCell = (value: string | number) => {
      const raw = String(value);
      // Prevent spreadsheet formula execution when opening exported catalogue data.
      const safe = /^[\s]*[=+@-]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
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
          csvCell(f.house),
          csvCell(f.name),
          csvCell(f.segment),
          csvCell(f.concentration),
          csvCell(f.heaviness !== null ? f.heaviness : 'Onbekend'),
          csvCell(f.temp),
          csvCell(f.notes.length ? f.notes.join(', ') : 'Onbekend'),
          csvCell(f.season || f.matrixSeason || 'Onbekend'),
          csvCell(f.provenance),
          csvCell(f.owned ? 'Ja' : 'Nee'),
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
    { key: 'schema', label: 'Schema & JSON' },
  ];

  const isMidnightNavyTab =
    activeTab === 'layering4d' ||
    activeTab === 'targets' ||
    activeTab === 'heritage' ||
    activeTab === 'schema';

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
            <button
              type="button"
              onClick={handleExportBackup}
              title="Volledige SCENTLAB-back-up downloaden"
              className="px-2.5 py-2 rounded-full border border-[#D7E2EA]/25 text-[10px] font-mono uppercase tracking-wider text-[#D7E2EA]/85 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
            >
              Backup
            </button>
            <button
              type="button"
              onClick={handleImportBackup}
              title="SCENTLAB-back-up herstellen"
              className="px-2.5 py-2 rounded-full border border-[#D7E2EA]/25 text-[10px] font-mono uppercase tracking-wider text-[#D7E2EA]/85 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
            >
              Import
            </button>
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
            macerationDaysOverrides={macerationDaysOverrides}
            skinProfile={skinChemistryProfile}
            zoneAllocation={zoneAllocation}
            onChangeZoneAllocation={setZoneAllocation}
            onSetFirstSprayDate={handleSetFirstSprayDate}
            onSetPurchaseDate={handleSetPurchaseDate}
            onIncrementMacerationDays={handleIncrementMacerationDays}
            onCycleBottleStatus={handleCycleBottleStatus}
            onUpdateSkinProfile={setSkinChemistryProfile}
            onActivePairChange={(baseId, topId) =>
              setActiveLayerPair((prev) =>
                prev.baseId === baseId && prev.topId === topId ? prev : { baseId, topId }
              )
            }
            onOpenTargets={() => {
              setActiveTab('targets');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHeritage={() => {
              setActiveTab('heritage');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSchemaView={() => {
              setActiveTab('schema');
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
            onCycleBottleStatus={handleCycleBottleStatus}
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

        {activeTab === 'schema' && (
          <SchemaBlueprintView
            bottles={allBottles}
            activeBaseId={activeLayerPair.baseId}
            activeTopId={activeLayerPair.topId}
            zoneAllocation={zoneAllocation}
            macerationDaysOverrides={macerationDaysOverrides}
            onResetDatabase={handleResetCustom}
            onNotify={showToast}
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
                <button
                  type="button"
                  onClick={() => setActiveTab('tester')}
                  className="px-3 py-1 rounded-full border border-[#D7E2EA]/25 text-[11px] font-mono uppercase tracking-wider text-[#D7E2EA]/80 hover:bg-[#D7E2EA]/10 transition cursor-pointer"
                >
                  Combi Tester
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
