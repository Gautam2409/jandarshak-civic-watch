import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  Building2,
  Clock,
  ExternalLink,
  IndianRupee,
  Layers,
  LayoutGrid,
  MapPin,
  Navigation,
  Share2,
  ShieldCheck,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { computeCostOverrunPct, formatCrore } from '../i18n/formatters';
import { matchesLocalityProject } from '../utils/localityMatch';
import { CivicProject, ProjectFundingTier, ProjectSector, ProjectStatus } from '../types/civic';
import { SourceBadge } from './SourceBadge';
import { LocalWorksSection } from './LocalWorksSection';

const STATUS_STYLE: Record<ProjectStatus, { badge: string; dot: string; bar: string }> = {
  completed: {
    badge: 'bg-[#E5F3ED] text-[#1E6B52] border-[#C3E2D5]',
    dot: '#1E6B52',
    bar: 'bg-[#1E6B52]',
  },
  under_construction: {
    badge: 'bg-[#E8F0F8] text-[#214A70] border-[#C5D8EC]',
    dot: '#214A70',
    bar: 'bg-[#214A70]',
  },
  delayed: {
    badge: 'bg-[#FBEAEA] text-[#9F2E2E] border-[#ECC8C8]',
    dot: '#9F2E2E',
    bar: 'bg-[#9F2E2E]',
  },
  approved: {
    badge: 'bg-[#FBF1E1] text-[#8A500D] border-[#EAD2AC]',
    dot: '#A66316',
    bar: 'bg-[#A66316]',
  },
  tendered: {
    badge: 'bg-[#FBF1E1] text-[#8A500D] border-[#EAD2AC]',
    dot: '#A66316',
    bar: 'bg-[#A66316]',
  },
  announced: {
    badge: 'bg-[#F3EDE3] text-[#525E6B] border-[#D8CFC2]',
    dot: '#525E6B',
    bar: 'bg-[#525E6B]',
  },
};

const FUNDING_TIER_META: Record<ProjectFundingTier, { en: string; hi: string; cls: string }> = {
  central: {
    en: 'Central Govt',
    hi: 'केंद्र सरकार',
    cls: 'bg-[#E8F0F8] text-[#1B4268] border-[#BCD4EC]',
  },
  state: {
    en: 'State Govt',
    hi: 'राज्य सरकार',
    cls: 'bg-[#F9EAE4] text-[#9A3818] border-[#EBC7B8]',
  },
  joint: {
    en: 'Centre + State Joint',
    hi: 'केंद्र + राज्य संयुक्त',
    cls: 'bg-[#EDE8F6] text-[#4C2F7A] border-[#D3C6EC]',
  },
};

const SECTORS: { id: 'all' | ProjectSector; label: { en: string; hi: string } }[] = [
  { id: 'all', label: { en: 'All Sectors', hi: 'सभी क्षेत्र' } },
  { id: 'highways', label: { en: 'Highways & Expressways', hi: 'हाईवे व एक्सप्रेसवे' } },
  { id: 'rail_metro', label: { en: 'Metro & Railways', hi: 'मेट्रो व रेल' } },
  { id: 'health', label: { en: 'AIIMS & Hospitals', hi: 'एम्स व अस्पताल' } },
  { id: 'water_irrigation', label: { en: 'Water & Irrigation', hi: 'पेयजल व सिंचाई' } },
  { id: 'urban_housing', label: { en: 'Urban & Smart City', hi: 'शहरी विकास व स्मार्ट सिटी' } },
  { id: 'industry_aviation', label: { en: 'Airports & Industry', hi: 'एयरपोर्ट व उद्योग' } },
];

const TILE_PROVIDERS = {
  esri: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap contributors',
    label: { en: 'Clean Atlas (Esri)', hi: 'एटलस नक्शा (Esri)' },
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: { en: 'Street Map (OSM)', hi: 'सड़क नक्शा (OSM)' },
  },
};

export const ProjectsTracker: React.FC = () => {
  const {
    lang,
    activeStatePack,
    selectedLocality,
    projectsSubView,
    setProjectsSubView,
    spotlightProjectId,
    setSpotlightProjectId,
    openShare,
  } = useCivic();

  const [scopeMode, setScopeMode] = useState<'area' | 'state'>('area');
  const [sectorFilter, setSectorFilter] = useState<'all' | ProjectSector>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [fundingFilter, setFundingFilter] = useState<'all' | ProjectFundingTier>('all');
  const [paimanaOnly, setPaimanaOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [mapStyle, setMapStyle] = useState<'esri' | 'osm'>('esri');
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(spotlightProjectId);

  const stateProjects = activeStatePack?.projects ?? [];
  const stateLocalWorks = activeStatePack?.localWorks ?? [];

  // Reset filters cleanly on area switch unless arriving via deep-linked spotlight
  useEffect(() => {
    if (spotlightProjectId) {
      const target = stateProjects.find((p) => p.id === spotlightProjectId);
      if (target) {
        setSectorFilter('all');
        setStatusFilter('all');
        setFundingFilter('all');
        setPaimanaOnly(false);
        setFocusedProjectId(spotlightProjectId);
        return;
      }
    }
    setScopeMode('area');
    setSectorFilter('all');
    setStatusFilter('all');
    setFundingFilter('all');
    setPaimanaOnly(false);
    setFocusedProjectId(null);
  }, [spotlightProjectId, selectedLocality?.id, stateProjects]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());

  const exactAreaProjects = useMemo(() => {
    if (!selectedLocality) return stateProjects;
    return stateProjects.filter((p) => matchesLocalityProject(p, selectedLocality));
  }, [stateProjects, selectedLocality]);

  const isStatewideFallback = scopeMode === 'area' && exactAreaProjects.length === 0;

  const baseGeoProjects = useMemo(() => {
    if (scopeMode === 'state' || exactAreaProjects.length === 0) return stateProjects;
    return exactAreaProjects;
  }, [scopeMode, exactAreaProjects, stateProjects]);

  const filtered = useMemo(() => {
    return baseGeoProjects
      .filter((p) => {
        if (sectorFilter !== 'all' && p.sector !== sectorFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (fundingFilter !== 'all' && p.fundingTier !== fundingFilter) return false;
        if (paimanaOnly && !p.paimanaTracked) return false;
        return true;
      })
      .sort((a, b) => (b.revisedCostCr ?? b.sanctionedCostCr) - (a.revisedCostCr ?? a.sanctionedCostCr));
  }, [baseGeoProjects, sectorFilter, statusFilter, fundingFilter, paimanaOnly]);

  const displayedProjects = useMemo(() => {
    if (!focusedProjectId) return filtered;
    const matchInFiltered = filtered.filter((p) => p.id === focusedProjectId);
    if (matchInFiltered.length > 0) return matchInFiltered;
    const matchState = stateProjects.filter((p) => p.id === focusedProjectId);
    return matchState.length > 0 ? matchState : filtered;
  }, [filtered, focusedProjectId, stateProjects]);

  const focusedProject = useMemo(
    () => (focusedProjectId ? stateProjects.find((p) => p.id === focusedProjectId) ?? null : null),
    [focusedProjectId, stateProjects]
  );

  const stats = useMemo(() => {
    const totalCost = filtered.reduce((sum, p) => sum + (p.revisedCostCr ?? p.sanctionedCostCr), 0);
    const delayed = filtered.filter(
      (p) =>
        p.status === 'delayed' ||
        (p.status !== 'completed' && p.originalCompletion !== p.expectedCompletion)
    ).length;
    const paimana = filtered.filter((p) => p.paimanaTracked).length;
    const avgProgress =
      filtered.length > 0
        ? Math.round(filtered.reduce((sum, p) => sum + p.progressPercent, 0) / filtered.length)
        : 0;
    return { totalCost, delayed, paimana, avgProgress };
  }, [filtered]);

  // Initialize Leaflet Map whenever Major Infrastructure view is active
  useEffect(() => {
    if (projectsSubView !== 'major' || !activeStatePack) return;
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: activeStatePack.center,
      zoom: activeStatePack.defaultZoom,
      scrollWheelZoom: false,
    });
    const initialTile = L.tileLayer(TILE_PROVIDERS.esri.url, {
      attribution: TILE_PROVIDERS.esri.attribution,
      maxZoom: 18,
    }).addTo(map);

    tileLayerRef.current = initialTile;
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, [projectsSubView, activeStatePack]);

  // Swap base map layer when user toggles Street Map / Clean Atlas
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_PROVIDERS[mapStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [mapStyle]);

  // Rebuild HTML pin markers ONLY when the filtered project list, language, or view changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer || !activeStatePack) return;

    layer.clearLayers();
    markersByIdRef.current.clear();

    const coords: [number, number][] = [];

    const makePinIcon = (color: string, active: boolean) =>
      L.divIcon({
        className: 'jandarshak-map-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
        html: `<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
          <span style="display:block;width:${active ? 20 : 15}px;height:${active ? 20 : 15}px;border-radius:9999px;background:${color};border:${active ? 3 : 2.5}px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.42);transition:transform 150ms ease;"></span>
        </div>`,
      });

    filtered.forEach((proj, idx) => {
      const latOffset = ((idx % 3) - 1) * 0.0022;
      const lngOffset = (Math.floor(idx / 3) % 3 - 1) * 0.0022;
      const pinCoords: [number, number] = [
        proj.coordinates[0] + latOffset,
        proj.coordinates[1] + lngOffset,
      ];
      coords.push(pinCoords);
      const color = STATUS_STYLE[proj.status].dot;

      const marker = L.marker(pinCoords, {
        icon: makePinIcon(color, false),
        riseOnHover: true,
      });

      const costText = formatCrore(proj.revisedCostCr ?? proj.sanctionedCostCr, lang);
      const statusLabel = t(UI.projects.statusLabels[proj.status], lang);
      const tierLabel = t(FUNDING_TIER_META[proj.fundingTier], lang);

      marker.bindPopup(
        `
        <div style="padding:12px 14px; font-family: 'Plus Jakarta Sans','Noto Sans Devanagari',sans-serif;">
          <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:0.04em;">
            ${tierLabel} · ${proj.agency} · ${statusLabel}
          </div>
          <div style="font-size:14px;font-weight:700;color:#18212D;margin-top:4px;line-height:1.3;">
            ${t(proj.name, lang)}
          </div>
          <div style="font-size:12px;color:#525E6B;margin-top:6px;">
            <strong>${costText}</strong> · ${proj.progressPercent}% ${lang === 'hi' ? 'पूर्ण' : 'done'} · ${lang === 'hi' ? 'लक्ष्य' : 'Target'}: ${proj.expectedCompletion}
          </div>
          <div style="font-size:12px;color:#18212D;margin-top:6px;padding-top:6px;border-top:1px solid #EAE2D6;line-height:1.4;">
            ${t(proj.whatChangesForYou, lang)}
          </div>
        </div>
      `,
        { maxWidth: 260, autoPanPadding: [24, 24] }
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setFocusedProjectId(proj.id);
      });

      marker.addTo(layer);
      markersByIdRef.current.set(proj.id, marker);
    });

    if (coords.length > 0) {
      map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 11 });
    } else if (selectedLocality && activeStatePack.districts[selectedLocality.districtId]) {
      const dist = activeStatePack.districts[selectedLocality.districtId];
      map.flyTo(dist.center, dist.defaultZoom, { duration: 0.6 });
    } else {
      map.flyTo(activeStatePack.center, activeStatePack.defaultZoom, { duration: 0.6 });
    }
  }, [filtered, lang, projectsSubView, activeStatePack, selectedLocality]);

  // Style & open popup for the selected marker cleanly without destroying layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersByIdRef.current.forEach((marker, id) => {
      const proj = stateProjects.find((p) => p.id === id);
      if (!proj) return;
      const color = STATUS_STYLE[proj.status].dot;
      const active = id === focusedProjectId;
      marker.setIcon(
        L.divIcon({
          className: 'jandarshak-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
          html: `<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
            <span style="display:block;width:${active ? 20 : 15}px;height:${active ? 20 : 15}px;border-radius:9999px;background:${color};border:${active ? 3 : 2.5}px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.42);"></span>
          </div>`,
        })
      );
      marker.setZIndexOffset(active ? 500 : 0);
    });

    if (focusedProjectId) {
      const marker = markersByIdRef.current.get(focusedProjectId);
      if (marker) {
        map.panTo(marker.getLatLng(), { animate: true, duration: 0.4 });
        marker.openPopup();
      }
    } else {
      map.closePopup();
    }
  }, [focusedProjectId, stateProjects]);

  if (!selectedLocality || !activeStatePack) return null;

  const handleLocateOnMap = (proj: CivicProject) => {
    setFocusedProjectId(proj.id);
    mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleShareProject = (proj: CivicProject) => {
    const cost = formatCrore(proj.revisedCostCr ?? proj.sanctionedCostCr, lang);
    openShare({
      title: `🏗️ ${t(proj.name, lang)}`,
      body: `${proj.agency} · ${t(proj.geoLabel, lang)}\n${t(UI.projects.sanctioned, lang)}: ${cost} | ${t(
        UI.projects.progress,
        lang
      )}: ${proj.progressPercent}% | ${t(UI.projects.target, lang)}: ${proj.expectedCompletion}\n\n${t(
        UI.projects.impactLabel,
        lang
      )}: ${t(proj.whatChangesForYou, lang)}`,
      pathQuery: `lang=${lang}&tab=projects&area=${selectedLocality.id}`,
    });
  };

  const stateGrievance = activeStatePack.grievances[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B54724]">
            <Building2 className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? `विकास परियोजनाएं · ${t(activeStatePack.stateName, lang)}`
                : `Infrastructure & Public Works · ${t(activeStatePack.stateName, lang)}`}
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#18212D] mt-1">
            {t(UI.projects.title, lang)}
          </h1>
          <p className="text-sm sm:text-base text-[#525E6B] mt-1.5 max-w-2xl">
            {t(UI.projects.subtitle, lang)}
          </p>
        </div>

        <div className="inline-flex items-center bg-[#F3EDE3] p-1 rounded-xl border border-[#D8CFC2] self-start">
          <button
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === 'cards' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t(UI.parliament.cardView, lang)}</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === 'table' ? 'bg-white text-[#18212D] shadow-xs' : 'text-[#525E6B]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{t(UI.parliament.tableView, lang)}</span>
          </button>
        </div>
      </div>

      {/* Active Area Scope Banner */}
      <div className="rounded-xl bg-[#F9EAE4]/80 border border-[#EBC7B8] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-[#8C3317] font-medium">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>
            {isStatewideFallback
              ? lang === 'hi'
                ? `${t(selectedLocality.name, lang)} के लिए अलग ₹150+ करोड़ प्रोजेक्ट सूचीबद्ध नहीं है — ${t(
                    activeStatePack.stateName,
                    lang
                  )} के प्रमुख कॉरिडोर व राज्य प्रोजेक्ट्स दिखाए जा रहे हैं`
                : `No ₹150+ Cr project is mapped exclusively to ${t(
                    selectedLocality.name,
                    lang
                  )} yet — showing major tracked infrastructure across ${t(
                    activeStatePack.stateName,
                    lang
                  )}`
              : scopeMode === 'area'
              ? lang === 'hi'
                ? `फ़िल्टर सक्रिय: ${t(selectedLocality.name, lang)} व संबंधित कॉरिडोर के प्रोजेक्ट्स`
                : `Constituency & corridor filter: projects serving ${t(selectedLocality.name, lang)}`
              : lang === 'hi'
              ? `पूरे ${t(activeStatePack.stateName, lang)} के सभी ट्रैक किए गए प्रोजेक्ट्स`
              : `Showing all tracked flagship projects across ${t(activeStatePack.stateName, lang)}`}
          </span>
        </div>
        {exactAreaProjects.length > 0 && exactAreaProjects.length < stateProjects.length && (
          <div className="inline-flex items-center bg-white p-0.5 rounded-lg border border-[#EBC7B8] self-start sm:self-auto shrink-0">
            <button
              onClick={() => {
                setFocusedProjectId(null);
                setScopeMode('area');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                scopeMode === 'area' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
              }`}
            >
              {lang === 'hi' ? 'मेरा क्षेत्र' : 'My Area'} ({exactAreaProjects.length})
            </button>
            <button
              onClick={() => {
                setFocusedProjectId(null);
                setScopeMode('state');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                scopeMode === 'state' ? 'bg-[#B54724] text-white' : 'text-[#525E6B]'
              }`}
            >
              {lang === 'hi'
                ? `पूरा ${t(activeStatePack.stateName, lang)}`
                : `All ${t(activeStatePack.stateName, lang)}`}{' '}
              ({stateProjects.length})
            </button>
          </div>
        )}
      </div>

      {/* 2-CARD VISUAL SWITCHER: Major Infrastructure vs Neighborhood MP/MLA Fund Works */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => setProjectsSubView('major')}
          className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
            projectsSubView === 'major'
              ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-md'
              : 'bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#94A3B8]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <Building2
                className={`w-4 h-4 ${projectsSubView === 'major' ? 'text-[#FDBA74]' : 'text-[#C2410C]'}`}
              />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi'
                  ? 'बड़ी विकास परियोजनाएं और नक्शा'
                  : 'Major Infrastructure & Interactive Map'}
              </span>
            </div>
            <p
              className={`text-xs mt-1 ${
                projectsSubView === 'major' ? 'text-[#CBD5E1]' : 'text-[#475569]'
              }`}
            >
              {lang === 'hi'
                ? 'हाईवे (NHAI), मेट्रो, एम्स, रेलवे, एयरपोर्ट व पेयजल कॉरिडोर'
                : 'Highways (NHAI), Metro, AIIMS, Railways, Airports & Water'}
            </p>
          </div>
          <span
            className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
              projectsSubView === 'major' ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#0F172A]'
            }`}
          >
            {baseGeoProjects.length}
          </span>
        </button>

        <button
          onClick={() => setProjectsSubView('local_funds')}
          className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer flex items-start justify-between gap-3 ${
            projectsSubView === 'local_funds'
              ? 'bg-[#047857] text-white border-[#047857] shadow-md'
              : 'bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#047857]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <Sparkles
                className={`w-4 h-4 ${
                  projectsSubView === 'local_funds' ? 'text-[#A7F3D0]' : 'text-[#047857]'
                }`}
              />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi'
                  ? 'सांसद निधि (MPLADS eSakshi) व स्थानीय कार्य'
                  : 'MP/MLA Constituency Fund Works (eSakshi)'}
              </span>
            </div>
            <p
              className={`text-xs mt-1 ${
                projectsSubView === 'local_funds' ? 'text-[#D1FAE5]' : 'text-[#475569]'
              }`}
            >
              {lang === 'hi'
                ? '₹5 करोड़/वर्ष सांसद निधि ट्रैकर, गली निर्माण, सोलर लाइट व स्कूल सुविधाएं'
                : '₹5 Cr/yr MP local fund tracker, neighborhood roads, lights & school works'}
            </p>
          </div>
          <span
            className={`text-xs font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
              projectsSubView === 'local_funds'
                ? 'bg-white/20 text-white'
                : 'bg-[#ECFDF5] text-[#047857]'
            }`}
          >
            {stateLocalWorks.length > 0 ? stateLocalWorks.length : 'eSakshi'}
          </span>
        </button>
      </div>

      {projectsSubView === 'local_funds' ? (
        <LocalWorksSection />
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#D8CFC2] p-4">
              <p className="text-xs text-[#525E6B] font-medium">
                {lang === 'hi' ? 'कुल ट्रैक परियोजनाएं' : 'Tracked Projects'}
              </p>
              <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#18212D] mt-1">
                {filtered.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#D8CFC2] p-4">
              <p className="text-xs text-[#525E6B] font-medium">
                {lang === 'hi' ? 'कुल स्वीकृत लागत (कॉरिडोर सहित)' : 'Combined Cost (incl. corridors)'}
              </p>
              <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#18212D] mt-1">
                {formatCrore(stats.totalCost, lang)}
              </p>
              <p className="text-[10px] text-[#525E6B] mt-0.5">
                {lang === 'hi'
                  ? 'इसमें बहु-जिला कॉरिडोर का पूर्ण बजट शामिल है'
                  : 'Includes full multi-district corridor budgets'}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#D8CFC2] p-4">
              <p className="text-xs text-[#525E6B] font-medium">
                {lang === 'hi' ? 'औसत भौतिक प्रगति' : 'Avg. Physical Progress'}
              </p>
              <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#214A70] mt-1">
                {stats.avgProgress}%
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#D8CFC2] p-4">
              <p className="text-xs text-[#525E6B] font-medium">
                {lang === 'hi' ? 'संशोधित / बढ़ी समय-सीमा' : 'Revised / Extended Timeline'}
              </p>
              <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#9F2E2E] mt-1">
                {stats.delayed}
              </p>
              <p className="text-[10px] text-[#525E6B] mt-0.5">
                {lang === 'hi'
                  ? 'अपूर्ण कार्य जिनकी तिथि मूल लक्ष्य से आगे खिसकी'
                  : 'Incomplete works with expected date later than original target'}
              </p>
            </div>
          </div>

          {/* Interactive Map */}
          <div className="bg-white rounded-2xl border border-[#D8CFC2] overflow-hidden shadow-xs">
            <div className="px-4 py-3 bg-[#FAF7F2] border-b border-[#EAE2D6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#18212D] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#B54724]" />
                  <span>{t(UI.projects.mapTitle, lang)}</span>
                </h2>
                <p className="text-xs text-[#525E6B]">{t(UI.projects.mapHint, lang)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#525E6B]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1E6B52]" />
                    {t(UI.projects.statusLabels.completed, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#214A70]" />
                    {t(UI.projects.statusLabels.under_construction, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#9F2E2E]" />
                    {t(UI.projects.statusLabels.delayed, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#A66316]" />
                    {t(UI.projects.statusLabels.approved, lang)}
                  </span>
                </div>
                <button
                  onClick={() => setMapStyle((s) => (s === 'osm' ? 'esri' : 'osm'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#D8CFC2] text-[11px] font-semibold text-[#18212D] hover:border-[#B54724] cursor-pointer"
                  title="Switch map style"
                >
                  <Layers className="w-3.5 h-3.5 text-[#525E6B]" />
                  <span>{t(TILE_PROVIDERS[mapStyle].label, lang)}</span>
                </button>
              </div>
            </div>
            <div ref={mapContainerRef} className="w-full h-[270px] sm:h-[380px]" />
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl border border-[#D8CFC2] p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#D8CFC2] overflow-x-auto no-scrollbar max-w-full">
                {(['all', 'central', 'state', 'joint'] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => {
                      setFocusedProjectId(null);
                      setFundingFilter(tier);
                    }}
                    className={`py-1.5 sm:py-1 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      fundingFilter === tier
                        ? 'bg-[#214A70] text-white'
                        : 'text-[#525E6B] hover:text-[#18212D]'
                    }`}
                  >
                    {tier === 'all'
                      ? lang === 'hi'
                        ? 'सभी सरकार स्तर'
                        : 'All Govt Levels'
                      : t(FUNDING_TIER_META[tier], lang)}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setFocusedProjectId(null);
                    setStatusFilter(e.target.value as 'all' | ProjectStatus);
                  }}
                  aria-label="Filter by status"
                  className="py-1.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-xs font-semibold text-[#18212D]"
                >
                  <option value="all">{lang === 'hi' ? 'सभी स्थितियां' : 'All Statuses'}</option>
                  {(['under_construction', 'delayed', 'completed', 'approved', 'tendered'] as const).map(
                    (st) => (
                      <option key={st} value={st}>
                        {t(UI.projects.statusLabels[st], lang)}
                      </option>
                    )
                  )}
                </select>

                <button
                  onClick={() => {
                    setFocusedProjectId(null);
                    setPaimanaOnly((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    paimanaOnly
                      ? 'bg-[#214A70] text-white border-[#214A70]'
                      : 'bg-[#FAF7F2] text-[#18212D] border-[#D8CFC2]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t(UI.projects.paimanaBadge, lang)}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {SECTORS.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => {
                    setFocusedProjectId(null);
                    setSectorFilter(sec.id);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-medium border shrink-0 transition-colors cursor-pointer ${
                    sectorFilter === sec.id
                      ? 'bg-[#B54724] text-white border-[#B54724]'
                      : 'bg-[#FAF7F2] text-[#18212D] border-[#D8CFC2] hover:border-[#B54724]'
                  }`}
                >
                  {t(sec.label, lang)}
                </button>
              ))}
            </div>
          </div>

          {/* Active Map-Pin Filter Banner */}
          {focusedProject && (
            <div className="rounded-xl bg-[#18212D] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm shadow-sm">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#F2B8A2] shrink-0" />
                <span>
                  <strong>
                    {lang === 'hi' ? 'नक्शे से चयनित परियोजना:' : 'Filtered by map pin:'}
                  </strong>{' '}
                  {t(focusedProject.name, lang)}
                </span>
              </div>
              <button
                onClick={() => {
                  setFocusedProjectId(null);
                  setSpotlightProjectId(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>
                  {lang === 'hi'
                    ? `सभी ${filtered.length} परियोजनाएं दिखाएं`
                    : `Show all ${filtered.length} projects`}
                </span>
              </button>
            </div>
          )}

          {/* CARDS OR TABLE */}
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {displayedProjects.map((proj) => {
                const stStyle = STATUS_STYLE[proj.status];
                const tierMeta = FUNDING_TIER_META[proj.fundingTier];
                const overrunPct = computeCostOverrunPct(proj.sanctionedCostCr, proj.revisedCostCr);
                const isDirectConstituencyHit = matchesLocalityProject(proj, selectedLocality);
                const isNhai = proj.agency.includes('NHAI') || proj.agency.includes('MoRTH');

                return (
                  <article
                    key={proj.id}
                    className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition-all ${
                      focusedProjectId === proj.id
                        ? 'border-[#B54724] ring-2 ring-[#B54724]/20'
                        : isDirectConstituencyHit
                        ? 'border-[#18212D]'
                        : 'border-[#D8CFC2]'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${tierMeta.cls}`}
                          >
                            {t(tierMeta, lang)}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${stStyle.badge}`}
                          >
                            {t(UI.projects.statusLabels[proj.status], lang)}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F3EDE3] text-[#18212D]">
                            {proj.agency}
                          </span>
                          {proj.paimanaTracked && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E8F0F8] text-[#214A70]">
                              PAIMANA
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleLocateOnMap(proj)}
                            title={lang === 'hi' ? 'नक्शे पर देखें' : 'Show on map'}
                            className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-[#18212D] cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleShareProject(proj)}
                            title={lang === 'hi' ? 'साझा करें' : 'Share'}
                            className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-[#18212D] cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-editorial text-xl font-bold text-[#18212D] leading-snug">
                        {t(proj.name, lang)}
                      </h3>
                      <p className="text-xs text-[#525E6B] mt-1 flex items-center gap-1 flex-wrap">
                        <MapPin className="w-3.5 h-3.5 text-[#B54724] shrink-0" />
                        <span>{t(proj.geoLabel, lang)}</span>
                        {isDirectConstituencyHit && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-[#18212D] text-white text-[10px] font-bold">
                            {lang === 'hi' ? 'आपके क्षेत्र से जुड़ा' : 'Serves your constituency'}
                          </span>
                        )}
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-3 bg-[#FAF7F2] rounded-xl p-3 border border-[#EAE2D6]">
                        <div>
                          <div className="flex items-center gap-1 text-[11px] text-[#525E6B]">
                            <IndianRupee className="w-3 h-3" />
                            <span>{t(UI.projects.sanctioned, lang)}</span>
                          </div>
                          <div className="text-sm sm:text-base font-bold text-[#18212D] mt-0.5">
                            {formatCrore(proj.revisedCostCr ?? proj.sanctionedCostCr, lang)}
                          </div>
                          {overrunPct && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#9F2E2E]">
                              <AlertCircle className="w-3 h-3" />+{overrunPct}%{' '}
                              {lang === 'hi' ? 'लागत बढ़ी' : 'cost rise'}
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-1 text-[11px] text-[#525E6B]">
                            <Clock className="w-3 h-3" />
                            <span>{t(UI.projects.target, lang)}</span>
                          </div>
                          <div className="text-sm sm:text-base font-bold text-[#18212D] mt-0.5">
                            {proj.expectedCompletion}
                          </div>
                          {proj.originalCompletion !== proj.expectedCompletion && (
                            <span className="text-[11px] text-[#525E6B]">
                              {t(UI.projects.originalTarget, lang)}: {proj.originalCompletion}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                          <span className="text-[#525E6B]">{t(UI.projects.progress, lang)}</span>
                          <span className="text-[#18212D]">{proj.progressPercent}%</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#EFE9DF] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${stStyle.bar}`}
                            style={{ width: `${Math.max(4, proj.progressPercent)}%` }}
                          />
                        </div>
                        <p className="text-xs text-[#525E6B] mt-2 leading-relaxed">
                          {t(proj.statusNote, lang)}
                        </p>
                      </div>

                      <div className="mt-3.5 rounded-xl bg-[#E5F3ED]/60 border border-[#C3E2D5] p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B52]">
                          {t(UI.projects.impactLabel, lang)}
                        </p>
                        <p className="text-xs sm:text-sm text-[#18212D] mt-0.5 leading-relaxed">
                          {t(proj.whatChangesForYou, lang)}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs text-[#475569] px-1">
                        <span>
                          {lang === 'hi'
                            ? 'काम रुका है या सड़क पर समस्या है?'
                            : 'Spot a delay or safety issue?'}
                        </span>
                        <a
                          href={
                            isNhai
                              ? 'https://nhai.gov.in/'
                              : stateGrievance?.officialUrl ?? 'https://pgportal.gov.in/'
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#B91C1C] hover:underline"
                        >
                          <span>
                            {isNhai
                              ? lang === 'hi'
                                ? 'NHAI हेल्पलाइन 1033'
                                : 'NHAI Helpline 1033'
                              : stateGrievance
                              ? t(stateGrievance.portalName, lang)
                              : 'CPGRAMS'}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <SourceBadge
                      sources={proj.sources}
                      lastVerified={proj.lastVerified}
                      lang={lang}
                    />
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#D8CFC2] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F3EDE3] border-b border-[#D8CFC2] text-[#18212D]">
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'परियोजना' : 'Project'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'सरकार स्तर' : 'Govt Level'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'विभाग' : 'Agency'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'लागत' : 'Cost'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'प्रगति' : 'Progress'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'लक्ष्य' : 'Expected'}</th>
                      <th className="py-3 px-4 font-bold">{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D6]">
                    {displayedProjects.map((proj) => (
                      <tr key={proj.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-3 px-4 max-w-md">
                          <button
                            onClick={() => handleLocateOnMap(proj)}
                            className="text-left font-semibold text-[#18212D] hover:text-[#B54724] cursor-pointer"
                          >
                            {t(proj.name, lang)}
                          </button>
                          <div className="text-[11px] text-[#525E6B]">{t(proj.geoLabel, lang)}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                              FUNDING_TIER_META[proj.fundingTier].cls
                            }`}
                          >
                            {t(FUNDING_TIER_META[proj.fundingTier], lang)}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-medium">{proj.agency}</td>
                        <td className="py-3 px-4 whitespace-nowrap font-semibold">
                          {formatCrore(proj.revisedCostCr ?? proj.sanctionedCostCr, lang)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-bold">{proj.progressPercent}%</td>
                        <td className="py-3 px-4 whitespace-nowrap">{proj.expectedCompletion}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                              STATUS_STYLE[proj.status].badge
                            }`}
                          >
                            {t(UI.projects.statusLabels[proj.status], lang)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
