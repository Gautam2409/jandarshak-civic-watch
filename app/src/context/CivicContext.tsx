import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTab,
  CentralPackData,
  CivicScheme,
  DistrictId,
  GrievanceChannel,
  IndiaIndexData,
  Lang,
  Locality,
  StatePackData,
} from '../types/civic';

interface SharePayload {
  title: string;
  body: string;
  url: string;
}

interface CivicContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  indiaIndex: IndiaIndexData | null;
  centralPack: CentralPackData | null;
  activeStatePack: StatePackData | null;
  isLoadingData: boolean;
  loadError: string | null;
  selectedLocality: Locality | null;
  selectAreaById: (entryId: string) => Promise<void>;
  clearSelectedArea: () => void;
  localityScope: 'locality' | 'district';
  setLocalityScope: (scope: 'locality' | 'district') => void;
  districtFilter: DistrictId | 'all';
  setDistrictFilter: (d: DistrictId | 'all') => void;
  projectsSubView: 'major' | 'local_funds';
  setProjectsSubView: (v: 'major' | 'local_funds') => void;
  spotlightProjectId: string | null;
  setSpotlightProjectId: (id: string | null) => void;
  spotlightSchemeId: string | null;
  setSpotlightSchemeId: (id: string | null) => void;
  jumpToProject: (projectId: string) => void;
  jumpToScheme: (schemeId: string, isAreaMission?: boolean) => void;
  allSchemesForState: CivicScheme[];
  allGrievancesForState: GrievanceChannel[];
  sharePayload: SharePayload | null;
  openShare: (payload: Omit<SharePayload, 'url'> & { pathQuery?: string }) => void;
  closeShare: () => void;
}

const CivicContext = createContext<CivicContextValue | null>(null);
const SESSION_AREA_KEY = 'jandarshak_selected_area_v2';

function readInitialUrlParams() {
  if (typeof window === 'undefined') {
    return { lang: 'en' as Lang, tab: 'home' as ActiveTab, areaId: null as string | null };
  }
  const params = new URLSearchParams(window.location.search);
  const langParam: Lang = params.get('lang') === 'hi' ? 'hi' : 'en';
  const tabParam = params.get('tab');
  const validTabs: ActiveTab[] = [
    'home',
    'parliament',
    'assembly',
    'projects',
    'schemes',
    'area_schemes',
    'tenders',
  ];
  const tab: ActiveTab = validTabs.includes(tabParam as ActiveTab) ? (tabParam as ActiveTab) : 'home';
  const areaParam = params.get('area') || window.sessionStorage.getItem(SESSION_AREA_KEY) || null;
  return { lang: langParam, tab, areaId: areaParam };
}

export const CivicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => readInitialUrlParams(), []);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [activeTab, setActiveTabState] = useState<ActiveTab>(initial.tab);
  const [indiaIndex, setIndiaIndex] = useState<IndiaIndexData | null>(null);
  const [centralPack, setCentralPack] = useState<CentralPackData | null>(null);
  const [activeStatePack, setActiveStatePack] = useState<StatePackData | null>(null);
  const [selectedLocality, setSelectedLocalityState] = useState<Locality | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [localityScope, setLocalityScope] = useState<'locality' | 'district'>('locality');
  const [districtFilter, setDistrictFilterState] = useState<DistrictId | 'all'>('all');
  const [projectsSubView, setProjectsSubView] = useState<'major' | 'local_funds'>('major');
  const [spotlightProjectId, setSpotlightProjectId] = useState<string | null>(null);
  const [spotlightSchemeId, setSpotlightSchemeId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);

  const statePackCacheRef = useRef<Map<string, StatePackData>>(new Map());

  const fetchStatePack = useCallback(async (stateId: string): Promise<StatePackData> => {
    const cached = statePackCacheRef.current.get(stateId);
    if (cached) return cached;
    const res = await fetch(`./data/states/${stateId}.json`);
    if (!res.ok) {
      throw new Error(`Could not load state data for ${stateId}`);
    }
    const data = (await res.json()) as StatePackData;
    statePackCacheRef.current.set(stateId, data);
    return data;
  }, []);

  const applyResolvedLocality = useCallback((pack: StatePackData, loc: Locality) => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(null);
    setActiveStatePack(pack);
    setSelectedLocalityState(loc);
    setDistrictFilterState(loc.districtId);
    setLocalityScope(loc.selectionKind === 'district' ? 'district' : 'locality');
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_AREA_KEY, loc.id);
    }
  }, []);

  // Load nationwide index & central pack once on startup
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setIsLoadingData(true);
        const [idxRes, cenRes] = await Promise.all([
          fetch('./data/india-index.json'),
          fetch('./data/central-pack.json'),
        ]);
        if (!idxRes.ok || !cenRes.ok) {
          throw new Error('Failed to load nationwide civic index.');
        }
        const [idxData, cenData] = (await Promise.all([
          idxRes.json(),
          cenRes.json(),
        ])) as [IndiaIndexData, CentralPackData];
        if (cancelled) return;
        setIndiaIndex(idxData);
        setCentralPack(cenData);

        if (initial.areaId) {
          const entry = idxData.entries.find((e) => e.id === initial.areaId);
          if (entry) {
            const pack = await fetchStatePack(entry.stateId);
            if (!cancelled) {
              const loc = pack.localities.find((l) => l.id === entry.id) ?? null;
              if (loc) applyResolvedLocality(pack, loc);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load data');
        }
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initial.areaId, fetchStatePack, applyResolvedLocality]);

  const selectAreaById = useCallback(
    async (entryId: string) => {
      if (!indiaIndex) return;
      // Fast path if already inside the loaded state pack
      if (activeStatePack) {
        const direct = activeStatePack.localities.find((l) => l.id === entryId);
        if (direct) {
          applyResolvedLocality(activeStatePack, direct);
          return;
        }
      }
      const entry = indiaIndex.entries.find((e) => e.id === entryId);
      if (!entry) return;
      try {
        setIsLoadingData(true);
        setLoadError(null);
        const pack = await fetchStatePack(entry.stateId);
        const loc = pack.localities.find((l) => l.id === entryId) ?? pack.localities[0] ?? null;
        if (loc) {
          applyResolvedLocality(pack, loc);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to load constituency data');
      } finally {
        setIsLoadingData(false);
      }
    },
    [indiaIndex, activeStatePack, fetchStatePack, applyResolvedLocality]
  );

  const clearSelectedArea = useCallback(() => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(null);
    setSelectedLocalityState(null);
    setDistrictFilterState('all');
    setLocalityScope('locality');
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_AREA_KEY);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (lang === 'hi') params.set('lang', 'hi');
    if (activeTab !== 'home') params.set('tab', activeTab);
    if (selectedLocality) params.set('area', selectedLocality.id);
    const qs = params.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }, [lang, activeTab, selectedLocality]);

  const setActiveTab = (tab: ActiveTab) => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(null);
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const setDistrictFilter = (d: DistrictId | 'all') => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(null);
    setDistrictFilterState(d);
    if (d === 'all') {
      setLocalityScope('district');
    } else if (selectedLocality && selectedLocality.districtId !== d) {
      setLocalityScope('district');
    }
  };

  const jumpToProject = (projectId: string) => {
    setProjectsSubView('major');
    setSpotlightSchemeId(null);
    setSpotlightProjectId(projectId);
    setActiveTabState('projects');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToScheme = (schemeId: string, isAreaMission = false) => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(schemeId);
    setActiveTabState(isAreaMission ? 'area_schemes' : 'schemes');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const allSchemesForState = useMemo(() => {
    const stateList = activeStatePack?.stateSchemes ?? [];
    const centralList = centralPack?.schemes ?? [];
    return [...stateList, ...centralList];
  }, [activeStatePack, centralPack]);

  const allGrievancesForState = useMemo(() => {
    const stateList = activeStatePack?.grievances ?? [];
    const centralList = centralPack?.grievances ?? [];
    return [...stateList, ...centralList];
  }, [activeStatePack, centralPack]);

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'hi' : 'en'));

  const openShare = (payload: Omit<SharePayload, 'url'> & { pathQuery?: string }) => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin + window.location.pathname
        : 'https://gautam2409.github.io/jandarshak-civic-watch/';
    const url = payload.pathQuery ? `${base}?${payload.pathQuery}` : window.location.href;
    setSharePayload({ title: payload.title, body: payload.body, url });
  };

  const closeShare = () => setSharePayload(null);

  return (
    <CivicContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        activeTab,
        setActiveTab,
        indiaIndex,
        centralPack,
        activeStatePack,
        isLoadingData,
        loadError,
        selectedLocality,
        selectAreaById,
        clearSelectedArea,
        localityScope,
        setLocalityScope,
        districtFilter,
        setDistrictFilter,
        projectsSubView,
        setProjectsSubView,
        spotlightProjectId,
        setSpotlightProjectId,
        spotlightSchemeId,
        setSpotlightSchemeId,
        jumpToProject,
        jumpToScheme,
        allSchemesForState,
        allGrievancesForState,
        sharePayload,
        openShare,
        closeShare,
      }}
    >
      {children}
    </CivicContext.Provider>
  );
};

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) throw new Error('useCivic must be used within CivicProvider');
  return ctx;
}
