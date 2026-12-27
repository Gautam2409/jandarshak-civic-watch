import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Gift,
  IdCard,
  MapPinned,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { UI, t } from '../i18n/translations';
import { CivicScheme, EligibilityProfile, SchemeCategory } from '../types/civic';
import { SourceBadge } from './SourceBadge';

const INITIAL_PROFILE: EligibilityProfile = {
  state: '',
  age: '',
  gender: '',
  category: '',
  annualIncomeLakh: '',
  occupation: '',
  hasGirlChild: false,
  hasDisability: false,
};

function incomeBracketToApproxLakh(bracket: EligibilityProfile['annualIncomeLakh']): number | null {
  switch (bracket) {
    case 'under_1':
      return 0.8;
    case '1_to_1.8':
      return 1.5;
    case '1.8_to_3':
      return 2.5;
    case '3_to_8':
      return 5.5;
    case 'above_8':
      return 12;
    default:
      return null;
  }
}

function matchesProfile(scheme: CivicScheme, profile: EligibilityProfile): boolean {
  const r = scheme.rules;
  if (profile.state && !r.states.includes('all') && !r.states.includes(profile.state)) {
    return false;
  }

  if (profile.age !== '') {
    const age = Number(profile.age);
    if (!Number.isNaN(age)) {
      if (r.minAge !== undefined && age < r.minAge) return false;
      if (r.maxAge !== undefined && age > r.maxAge) return false;
    }
  }

  if (profile.gender && r.genders && !r.genders.includes('any')) {
    if (profile.gender === 'female' && !r.genders.includes('female')) return false;
    if (profile.gender === 'male' && !r.genders.includes('male')) return false;
  }

  const approxIncome = incomeBracketToApproxLakh(profile.annualIncomeLakh);
  if (approxIncome !== null && r.maxAnnualIncomeLakh !== undefined) {
    if (approxIncome > r.maxAnnualIncomeLakh) return false;
  }

  const hasStartedWizard = Boolean(
    profile.age !== '' ||
      profile.gender ||
      profile.annualIncomeLakh ||
      profile.occupation ||
      profile.category
  );

  // Strict occupation gating: never leak occupation-restricted schemes (Farmer/Student/Artisan/Vendor)
  // into profiles where user started filtering by age/income without selecting that occupation.
  if (r.occupations && !r.occupations.includes('any')) {
    if (profile.occupation) {
      if (!r.occupations.includes(profile.occupation)) return false;
    } else if (hasStartedWizard) {
      return false;
    }
  }

  if (profile.category && r.socialCategories && !r.socialCategories.includes('any')) {
    if (!r.socialCategories.includes(profile.category)) return false;
  }

  if (r.requiresGirlChild && !profile.hasGirlChild && hasStartedWizard) {
    return false;
  }

  if (r.requiresDisability && !profile.hasDisability && hasStartedWizard) {
    return false;
  }

  return true;
}

const CATEGORIES: { id: 'all' | SchemeCategory; label: { en: string; hi: string } }[] = [
  { id: 'all', label: { en: 'All Categories', hi: 'सभी श्रेणियां' } },
  { id: 'health', label: { en: 'Health', hi: 'स्वास्थ्य' } },
  { id: 'women_child', label: { en: 'Women & Daughters', hi: 'महिला व बेटियां' } },
  { id: 'farmers', label: { en: 'Farmers', hi: 'किसान' } },
  { id: 'housing_energy', label: { en: 'Housing & Solar/LPG', hi: 'आवास, सोलर व गैस' } },
  { id: 'education_youth', label: { en: 'Students & Youth', hi: 'छात्र व युवा' } },
  { id: 'pension_social', label: { en: 'Pensions & Security', hi: 'पेंशन व सुरक्षा' } },
  { id: 'business_jobs', label: { en: 'Jobs, Artisans & Loans', hi: 'रोजगार, कारीगर व लोन' } },
];

export const SchemeFinder: React.FC = () => {
  const {
    lang,
    selectedLocality,
    activeStatePack,
    allSchemesForState,
    setActiveTab,
    spotlightSchemeId,
    setSpotlightSchemeId,
    openShare,
  } = useCivic();

  const [profile, setProfile] = useState<EligibilityProfile>(() => ({
    ...INITIAL_PROFILE,
    state: selectedLocality?.stateId ?? '',
  }));
  const [stateScope, setStateScope] = useState<'both' | 'state_only' | 'central_only'>('both');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SchemeCategory>('all');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (selectedLocality) {
      setProfile((prev) => ({ ...prev, state: selectedLocality.stateId }));
      setStateScope('both');
    }
  }, [selectedLocality]);

  const totalPersonSchemes = useMemo(
    () => allSchemesForState.filter((s) => s.kind === 'person').length,
    [allSchemesForState]
  );
  const totalAreaMissions = useMemo(
    () => allSchemesForState.filter((s) => s.kind === 'place').length,
    [allSchemesForState]
  );

  const spotlightScheme = useMemo(
    () =>
      spotlightSchemeId
        ? allSchemesForState.find((s) => s.id === spotlightSchemeId && s.kind === 'person') ?? null
        : null,
    [spotlightSchemeId, allSchemesForState]
  );

  const personSchemes = useMemo(() => {
    if (spotlightScheme) return [spotlightScheme];
    const q = searchText.trim().toLowerCase();
    return allSchemesForState
      .filter((s) => s.kind === 'person')
      .filter((s) => {
        if (stateScope === 'state_only') return s.level !== 'central';
        if (stateScope === 'central_only') return s.level === 'central';
        return true;
      })
      .filter((s) => (categoryFilter === 'all' ? true : s.category === categoryFilter))
      .filter((s) => matchesProfile(s, profile))
      .filter((s) => {
        if (!q) return true;
        const blob = [
          s.name.en,
          s.name.hi,
          s.shortBenefit.en,
          s.shortBenefit.hi,
          s.plainExplanation.en,
          s.plainExplanation.hi,
          s.eligibilitySummary.en,
          s.eligibilitySummary.hi,
        ]
          .join(' ')
          .toLowerCase();
        return blob.includes(q);
      })
      .sort((a, b) => {
        const aIsState = a.level !== 'central' ? 0 : 1;
        const bIsState = b.level !== 'central' ? 0 : 1;
        return aIsState - bIsState;
      });
  }, [allSchemesForState, stateScope, profile, categoryFilter, searchText, spotlightScheme]);

  if (!selectedLocality || !activeStatePack) return null;

  const handleReset = () => {
    setProfile({
      ...INITIAL_PROFILE,
      state: selectedLocality.stateId,
    });
    setStateScope('both');
    setCategoryFilter('all');
    setSearchText('');
  };

  const handleShareScheme = (s: CivicScheme) => {
    openShare({
      title: `🎁 ${t(s.name, lang)}`,
      body: `${t(s.shortBenefit, lang)}\n\n${lang === 'hi' ? 'पात्रता' : 'Eligibility'}: ${t(
        s.eligibilitySummary,
        lang
      )}\n${lang === 'hi' ? 'आवेदन' : 'Apply'}: ${s.mySchemeUrl ?? s.applyUrl}`,
      pathQuery: `lang=${lang}&tab=schemes&area=${selectedLocality.id}`,
    });
  };

  const rail = activeStatePack.identityRail;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
          <Gift className="w-4 h-4" />
          <span>
            {lang === 'hi'
              ? `सरकारी योजनाएं · ${t(activeStatePack.stateName, lang)} + केंद्र सरकार`
              : `Government Schemes · ${t(activeStatePack.stateName, lang)} + Central Govt`}
          </span>
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F172A] mt-1">
          {t(UI.schemes.title, lang)}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1.5 max-w-2xl">
          {t(UI.schemes.subtitle, lang)}
        </p>
      </div>

      {/* 2-CARD VISUAL SWITCHER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => setActiveTab('schemes')}
          className="text-left rounded-2xl p-4 border-2 bg-[#047857] text-white border-[#047857] shadow-md flex items-start justify-between gap-3 cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#A7F3D0]" />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi' ? 'मेरे और परिवार के लिए योजनाएं' : 'Schemes for Me & My Family'}
              </span>
            </div>
            <p className="text-xs text-[#D1FAE5] mt-1">
              {lang === 'hi'
                ? 'स्वास्थ्य बीमा, महिला सहायता, छात्रवृत्ति, किसान सम्मान, सोलर व पेंशन'
                : 'Health cover, women DBT, scholarships, farmer support, solar & pensions'}
            </p>
          </div>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/20 text-white shrink-0">
            {totalPersonSchemes}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('area_schemes')}
          className="text-left rounded-2xl p-4 border-2 bg-white text-[#0F172A] border-[#DCE3EC] hover:border-[#1D4ED8] flex items-start justify-between gap-3 cursor-pointer transition-all"
        >
          <div>
            <div className="flex items-center gap-2">
              <MapPinned className="w-4 h-4 text-[#1D4ED8]" />
              <span className="text-sm sm:text-base font-bold">
                {lang === 'hi' ? 'जिले और इलाके के मिशन' : 'District & Area Public Missions'}
              </span>
            </div>
            <p className="text-xs text-[#475569] mt-1">
              {lang === 'hi'
                ? 'जल जीवन मिशन, अमृत 2.0, स्मार्ट सिटी, अमृत भारत स्टेशन व ग्रामीण सड़कें'
                : 'Jal Jeevan Mission, AMRUT 2.0, Smart City, Amrit Bharat Stations & PMGSY'}
            </p>
          </div>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] shrink-0">
            {totalAreaMissions}
          </span>
        </button>
      </div>

      {/* SPOTLIGHT BANNER */}
      {spotlightScheme && (
        <div className="rounded-2xl bg-[#0F172A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 text-[#6EE7B7] shrink-0" />
            <span>
              <strong>{lang === 'hi' ? 'चयनित योजना:' : 'Linked Scheme Spotlight:'}</strong>{' '}
              {t(spotlightScheme.name, lang)}
            </span>
          </div>
          <button
            onClick={() => setSpotlightSchemeId(null)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>
              {lang === 'hi'
                ? `सभी ${totalPersonSchemes} योजनाएं देखें`
                : `Show all ${totalPersonSchemes} schemes`}
            </span>
          </button>
        </div>
      )}

      {/* Disclaimer */}
      <div className="rounded-xl bg-[#FBF1E1] border border-[#EAD2AC] p-3.5 sm:p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#6E400C]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#A66316]" />
        <p className="leading-relaxed">{t(UI.schemes.disclaimer, lang)}</p>
      </div>

      {/* ELIGIBILITY QUESTIONNAIRE WIZARD */}
      <div className="bg-white rounded-2xl border-2 border-[#1E6B52]/30 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#18212D]">
            {t(UI.schemes.wizardTitle, lang)}
          </h2>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#525E6B] hover:text-[#B54724] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(UI.schemes.resetFilters, lang)}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-end">
          {/* 1. Scheme Source Level */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi' ? '1. योजना स्तर (राज्य + केंद्र)' : '1. Scheme Level (State + Central)'}
            </label>
            <select
              value={stateScope}
              onChange={(e) =>
                setStateScope(e.target.value as 'both' | 'state_only' | 'central_only')
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm font-medium text-[#18212D]"
            >
              <option value="both">
                {lang === 'hi'
                  ? `${t(activeStatePack.stateName, lang)} + केंद्र सरकार`
                  : `${t(activeStatePack.stateName, lang)} + Central Govt`}
              </option>
              <option value="state_only">
                {lang === 'hi'
                  ? `केवल ${t(activeStatePack.stateName, lang)} योजनाएं`
                  : `${t(activeStatePack.stateName, lang)} State Schemes Only`}
              </option>
              <option value="central_only">
                {lang === 'hi' ? 'केवल केंद्र सरकार योजनाएं' : 'Central Govt Schemes Only'}
              </option>
            </select>
          </div>

          {/* 2. Age */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi' ? '2. आयु (वर्षों में)' : '2. Age (in years)'}
            </label>
            <input
              type="number"
              min={0}
              max={110}
              value={profile.age}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  age: e.target.value === '' ? '' : Number(e.target.value),
                }))
              }
              placeholder={lang === 'hi' ? 'जैसे: 28, 62, 72' : 'e.g. 28, 62, 72'}
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm text-[#18212D]"
            />
          </div>

          {/* 3. Gender */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi'
                ? '3. किसके लिए देख रहे हैं?'
                : '3. Checking for whom? (Keep All for whole family)'}
            </label>
            <select
              value={profile.gender}
              onChange={(e) =>
                setProfile((p) => ({ ...p, gender: e.target.value as EligibilityProfile['gender'] }))
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm font-medium text-[#18212D]"
            >
              <option value="">
                {lang === 'hi' ? 'पूरा परिवार (महिला + पुरुष दोनों)' : 'Whole Family (Women & Men)'}
              </option>
              <option value="female">{lang === 'hi' ? 'केवल महिला / बेटी' : 'Women / Girls only'}</option>
              <option value="male">{lang === 'hi' ? 'केवल पुरुष' : 'Men only'}</option>
            </select>
          </div>

          {/* 4. Annual Family Income */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi' ? '4. वार्षिक पारिवारिक आय' : '4. Annual Family Income'}
            </label>
            <select
              value={profile.annualIncomeLakh}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  annualIncomeLakh: e.target.value as EligibilityProfile['annualIncomeLakh'],
                }))
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm font-medium text-[#18212D]"
            >
              <option value="">{lang === 'hi' ? 'सभी आय वर्ग' : 'Any income'}</option>
              <option value="under_1">{lang === 'hi' ? '₹1 लाख से कम' : 'Under ₹1 Lakh'}</option>
              <option value="1_to_1.8">{lang === 'hi' ? '₹1 लाख – ₹1.80 लाख' : '₹1 Lakh – ₹1.80 Lakh'}</option>
              <option value="1.8_to_3">{lang === 'hi' ? '₹1.80 लाख – ₹3 लाख' : '₹1.80 Lakh – ₹3 Lakh'}</option>
              <option value="3_to_8">{lang === 'hi' ? '₹3 लाख – ₹8 लाख' : '₹3 Lakh – ₹8 Lakh'}</option>
              <option value="above_8">{lang === 'hi' ? '₹8 लाख से अधिक' : 'Above ₹8 Lakh'}</option>
            </select>
          </div>

          {/* 5. Occupation */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi'
                ? '5. पेशा / कार्य (किसान/छात्र/व्यापार योजना हेतु चुनें)'
                : '5. Occupation (pick to unlock Farmer/Student/Business schemes)'}
            </label>
            <select
              value={profile.occupation}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  occupation: e.target.value as EligibilityProfile['occupation'],
                }))
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm font-medium text-[#18212D]"
            >
              <option value="">{lang === 'hi' ? 'कोई भी पेशा' : 'Any occupation'}</option>
              <option value="farmer">{lang === 'hi' ? 'किसान' : 'Farmer'}</option>
              <option value="student">{lang === 'hi' ? 'छात्र / विद्यार्थी' : 'Student'}</option>
              <option value="worker_artisan">{lang === 'hi' ? 'कारीगर / श्रमिक' : 'Artisan / Worker'}</option>
              <option value="business_vendor">
                {lang === 'hi' ? 'दुकानदार / रेहड़ी-पटरी / व्यापार' : 'Shopkeeper / Street Vendor / Business'}
              </option>
              <option value="homemaker">{lang === 'hi' ? 'गृहिणी' : 'Homemaker'}</option>
              <option value="salaried">{lang === 'hi' ? 'नौकरीपेशा' : 'Salaried'}</option>
              <option value="senior_retired">{lang === 'hi' ? 'वरिष्ठ नागरिक / सेवानिवृत्त' : 'Senior / Retired'}</option>
            </select>
          </div>

          {/* 6. Social Category */}
          <div>
            <label className="block text-xs font-bold text-[#525E6B] mb-1">
              {lang === 'hi' ? '6. सामाजिक वर्ग (वैकल्पिक)' : '6. Category (optional)'}
            </label>
            <select
              value={profile.category}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  category: e.target.value as EligibilityProfile['category'],
                }))
              }
              className="w-full py-2.5 px-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-sm font-medium text-[#18212D]"
            >
              <option value="">{lang === 'hi' ? 'सभी वर्ग' : 'All categories'}</option>
              <option value="general">{lang === 'hi' ? 'सामान्य (General)' : 'General'}</option>
              <option value="ews">{lang === 'hi' ? 'आर्थिक कमज़ोर (EWS)' : 'EWS'}</option>
              <option value="obc">{lang === 'hi' ? 'पिछड़ा वर्ग (OBC / BC)' : 'OBC / BC'}</option>
              <option value="sc">{lang === 'hi' ? 'अनुसूचित जाति (SC)' : 'SC'}</option>
              <option value="st">{lang === 'hi' ? 'अनुसूचित जनजाति (ST)' : 'ST'}</option>
            </select>
          </div>
        </div>

        {/* Quick Family Toggles */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.hasGirlChild}
              onChange={(e) => setProfile((p) => ({ ...p, hasGirlChild: e.target.checked }))}
              className="accent-[#1E6B52] w-4 h-4"
            />
            <span>{lang === 'hi' ? 'परिवार में बेटी है' : 'Girl child / daughter in family'}</span>
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] cursor-pointer">
            <input
              type="checkbox"
              checked={profile.hasDisability}
              onChange={(e) => setProfile((p) => ({ ...p, hasDisability: e.target.checked }))}
              className="accent-[#1E6B52] w-4 h-4"
            />
            <span>{lang === 'hi' ? 'दिव्यांगजन' : 'Person with disability'}</span>
          </label>
        </div>

        {/* State Identity Rail Helper */}
        <div className="rounded-xl bg-[#E5F3ED]/70 border border-[#C3E2D5] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2 text-[#18212D]">
            <IdCard className="w-4 h-4 text-[#1E6B52] shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>{t(rail.idName, lang)}</strong> —{' '}
              {lang === 'hi'
                ? `${t(activeStatePack.stateName, lang)} की राज्य योजनाओं के आवेदन में यह पहचान व पोर्टल सबसे उपयोगी है।`
                : `is the primary citizen ID & portal rail for ${t(activeStatePack.stateName, lang)} schemes.`}
            </span>
          </div>
          <a
            href={rail.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#1E6B52] hover:underline shrink-0"
          >
            <span>{t(rail.portalName, lang)}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Search & Category Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-[#525E6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'योजना खोजें (जैसे: आयुष्मान, सोलर, पेंशन)...'
                : 'Search schemes (Ayushman, Solar, Pension...)'
            }
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#1E6B52]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border shrink-0 transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-[#1E6B52] text-white border-[#1E6B52]'
                  : 'bg-white text-[#18212D] border-[#D8CFC2] hover:border-[#1E6B52]'
              }`}
            >
              {t(cat.label, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#18212D] flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-[#1E6B52]" />
          <span>
            {personSchemes.length} {t(UI.schemes.matchedCount, lang)}
          </span>
        </p>
        <a
          href="https://www.myscheme.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-[#214A70] hover:text-[#B54724] inline-flex items-center gap-1"
        >
          <span>
            {lang === 'hi'
              ? 'सभी 4,700+ योजनाएं (myScheme.gov.in)'
              : 'Full 4,700+ corpus on myScheme.gov.in'}
          </span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Matched Person Scheme Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {personSchemes.map((s) => {
          const isCentral = s.level === 'central';
          const levelBadge = isCentral
            ? {
                label: lang === 'hi' ? 'केंद्र सरकार (अखिल भारतीय)' : 'Central Govt (All-India)',
                cls: 'bg-[#E5F3ED] text-[#1E6B52]',
              }
            : {
                label: `${t(activeStatePack.stateName, lang)} ${lang === 'hi' ? 'सरकार' : 'Govt'}`,
                cls: 'bg-[#E8F0F8] text-[#214A70]',
              };

          return (
            <article
              key={s.id}
              className="bg-white rounded-2xl border border-[#D8CFC2] p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${levelBadge.cls}`}>
                    {levelBadge.label}
                  </span>
                  <button
                    onClick={() => handleShareScheme(s)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-xs font-semibold text-[#18212D] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'भेजें' : 'Share'}</span>
                  </button>
                </div>

                <h3 className="font-editorial text-xl font-bold text-[#18212D] leading-snug">
                  {t(s.name, lang)}
                </h3>

                <div className="mt-3 rounded-xl bg-[#E5F3ED]/70 border border-[#C3E2D5] px-3.5 py-2.5 text-sm font-bold text-[#144B39]">
                  {t(s.shortBenefit, lang)}
                </div>

                <p className="text-sm text-[#3C4B57] mt-3 leading-relaxed">
                  {t(s.plainExplanation, lang)}
                </p>

                <div className="mt-3 text-xs text-[#18212D] bg-[#FAF7F2] rounded-xl p-3 border border-[#EAE2D6]">
                  <span className="font-bold text-[#525E6B] uppercase tracking-wider text-[10px] block mb-1">
                    {lang === 'hi' ? 'कौन पात्र है?' : 'Who can get it?'}
                  </span>
                  {t(s.eligibilitySummary, lang)}
                </div>

                {s.stateIdRail && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#214A70]">
                    <IdCard className="w-4 h-4 shrink-0" />
                    <span>{t(s.stateIdRail, lang)}</span>
                  </div>
                )}

                {s.documents.length > 0 && (
                  <div className="mt-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#525E6B] flex items-center gap-1">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>{t(UI.schemes.documentsNeeded, lang)}</span>
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-[#3C4B57]">
                      {s.documents.map((doc, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-[#1E6B52] font-bold">•</span>
                          <span>{t(doc, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-3 text-xs text-[#525E6B] leading-relaxed">
                  <strong className="text-[#18212D]">{t(UI.schemes.howToApply, lang)}:</strong>{' '}
                  {t(s.whereToApply, lang)}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#EAE2D6]">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={s.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18212D] hover:bg-[#B54724] text-white text-xs font-semibold transition-colors"
                  >
                    <span>{t(UI.schemes.applyOfficial, lang)}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {s.mySchemeUrl && (
                    <a
                      href={s.mySchemeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F3EDE3] border border-[#D8CFC2] text-[#18212D] text-xs font-semibold transition-colors"
                    >
                      <span>{t(UI.schemes.mySchemeLink, lang)}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <SourceBadge
                  sources={s.sources}
                  lastVerified={s.lastVerified}
                  lang={lang}
                  compact
                />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
