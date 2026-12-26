import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ActiveTab, DistrictId, Lang, Locality } from '../types/civic';
import { LOCALITIES } from '../data/geographies';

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
  selectedLocality: Locality | null;
  setSelectedLocality: (loc: Locality | null) => void;
  localityScope: 'locality' | 'district';
  setLocalityScope: (scope: 'locality' | 'district') => void;
  districtFilter: DistrictId | 'all';
  setDistrictFilter: (d: DistrictId | 'all') => void;
  /** Sub-view inside Projects: major infrastructure vs neighborhood MPLADS/MLALADS works */
  projectsSubView: 'major' | 'local_funds';
  setProjectsSubView: (v: 'major' | 'local_funds') => void;
  /** Deep-link spotlight ID when jumping from a Parliament/Assembly card to a specific Project or Scheme */
  spotlightProjectId: string | null;
  setSpotlightProjectId: (id: string | null) => void;
  spotlightSchemeId: string | null;
  setSpotlightSchemeId: (id: string | null) => void;
  jumpToProject: (projectId: string) => void;
  jumpToScheme: (schemeId: string, isAreaMission?: boolean) => void;
  sharePayload: SharePayload | null;
  openShare: (payload: Omit<SharePayload, 'url'> & { pathQuery?: string }) => void;
  closeShare: () => void;
}

const CivicContext = createContext<CivicContextValue | null>(null);

function readInitialParams() {
  if (typeof window === 'undefined') {
    return { lang: 'en' as Lang, tab: 'home' as ActiveTab, locality: null as Locality | null };
  }
  const params = new URLSearchParams(window.location.search);
  const langParam = params.get('lang') === 'hi' ? 'hi' : 'en';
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
  const areaParam = params.get('area');
  const locality = areaParam ? LOCALITIES.find((l) => l.id === areaParam) ?? null : null;
  return { lang: langParam as Lang, tab, locality };
}

export const CivicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => readInitialParams(), []);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [activeTab, setActiveTabState] = useState<ActiveTab>(initial.tab);
  const [selectedLocality, setSelectedLocalityState] = useState<Locality | null>(initial.locality);
  const [localityScope, setLocalityScope] = useState<'locality' | 'district'>('locality');
  const [districtFilter, setDistrictFilterState] = useState<DistrictId | 'all'>(
    initial.locality ? initial.locality.districtId : 'all'
  );
  const [projectsSubView, setProjectsSubView] = useState<'major' | 'local_funds'>('major');
  const [spotlightProjectId, setSpotlightProjectId] = useState<string | null>(null);
  const [spotlightSchemeId, setSpotlightSchemeId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);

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

  const setSelectedLocality = (loc: Locality | null) => {
    setSpotlightProjectId(null);
    setSpotlightSchemeId(null);
    setSelectedLocalityState(loc);
    if (loc) {
      setDistrictFilterState(loc.districtId);
      setLocalityScope('locality');
    } else {
      setDistrictFilterState('all');
      setLocalityScope('district');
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

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'hi' : 'en'));

  const openShare = (payload: Omit<SharePayload, 'url'> & { pathQuery?: string }) => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin + window.location.pathname
        : 'https://jandarshak.in/';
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
        selectedLocality,
        setSelectedLocality,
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
