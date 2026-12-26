export type Lang = 'en' | 'hi';

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface SourceRef {
  publisher: string;
  url: string;
  label?: LocalizedText;
  retrievedAt: string; // YYYY-MM-DD
}

export type DistrictId = 'rewari' | 'jaipur';
export type StateId = 'haryana' | 'rajasthan';

export interface DistrictConfig {
  id: DistrictId;
  stateId: StateId;
  name: LocalizedText;
  stateName: LocalizedText;
  boundaryVintage: LocalizedText;
  boundaryNote: LocalizedText;
  center: [number, number];
  defaultZoom: number;
  stateIdentityRail: {
    idName: LocalizedText;
    portalName: LocalizedText;
    portalUrl: string;
    offlineCenter: LocalizedText;
  };
  tagline: LocalizedText;
}

export interface Authority {
  id: string;
  shortName: string;
  name: LocalizedText;
  role: LocalizedText;
  website: string;
  districtIds: DistrictId[];
}

export interface Representative {
  id: string;
  name: LocalizedText;
  role: 'MP_LS' | 'MP_RS' | 'MLA';
  house: LocalizedText;
  constituencyId: string;
  constituencyName: LocalizedText;
  party: string;
  term: string;
  isMinister?: boolean;
  ministerialPortfolio?: LocalizedText;
  civicContextNote?: LocalizedText;
  officialProfileUrl: string;
  districtIds: DistrictId[];
  source: SourceRef;
}

export interface Locality {
  id: string;
  name: LocalizedText;
  type: 'city' | 'town' | 'block' | 'locality' | 'industrial' | 'village';
  districtId: DistrictId;
  stateId: StateId;
  administrativeDistrictNote?: LocalizedText; // e.g., Kotputli-Behror retained after 2024 review
  assemblyId: string;
  assemblyName: LocalizedText;
  mlaId: string;
  lokSabhaId: string;
  lokSabhaName: LocalizedText;
  mpId: string;
  authorityIds: string[];
  aliases: string[]; // English, Hindi, phonetic transliteration (revadi, dharuheda, etc.)
  pinHint?: string;
}

export type ParliamentaryItemType =
  | 'starred_question'
  | 'unstarred_question'
  | 'rule_377'
  | 'debate'
  | 'committee_report'
  | 'mplads';

export interface ParliamentaryItem {
  id: string;
  house: 'Lok Sabha' | 'Rajya Sabha';
  session: LocalizedText;
  type: ParliamentaryItemType;
  questionNumber?: string;
  date: string; // YYYY-MM-DD
  memberId?: string;
  memberName: LocalizedText;
  memberRoleTag?: LocalizedText;
  askedBy: LocalizedText;
  askedByMeta: LocalizedText;
  answeredBy: LocalizedText;
  answeredByRole: LocalizedText;
  ministry: LocalizedText;
  topic: 'roads_rail' | 'health' | 'urban_metro' | 'water_energy' | 'industry_jobs' | 'agriculture_rural';
  title: LocalizedText;
  summary: LocalizedText;
  ministryAnswerGist: LocalizedText;
  whyItMatters: LocalizedText;
  keyFacts?: LocalizedText[];
  relatedProjectIds?: string[];
  relatedSchemeIds?: string[];
  geoTags: {
    districts: DistrictId[];
    lokSabhaIds?: string[];
    assemblyIds?: string[];
    places?: string[];
  };
  relevanceScore: number; // 1-100 local relevance
  relevanceReason: LocalizedText;
  sources: SourceRef[];
  lastVerified: string;
}

export type ProjectStatus =
  | 'announced'
  | 'approved'
  | 'tendered'
  | 'under_construction'
  | 'delayed'
  | 'completed';

export type ProjectSector =
  | 'highways'
  | 'rail_metro'
  | 'health'
  | 'urban_housing'
  | 'water_irrigation'
  | 'industry_aviation';

export type ProjectFundingTier = 'central' | 'state' | 'joint';

export interface CivicProject {
  id: string;
  name: LocalizedText;
  agency: string;
  agencyFull: LocalizedText;
  fundingTier: ProjectFundingTier;
  sector: ProjectSector;
  districtId: DistrictId;
  geoLabel: LocalizedText;
  assemblyIds?: string[];
  lokSabhaIds?: string[];
  coordinates: [number, number];
  sanctionedCostCr: number; // in ₹ crore
  revisedCostCr?: number;
  progressPercent: number; // 0-100
  originalCompletion: string; // e.g., "Dec 2025" or "2027"
  expectedCompletion: string;
  status: ProjectStatus;
  statusNote: LocalizedText;
  whatChangesForYou: LocalizedText;
  paimanaTracked: boolean; // ≥₹150cr central MoSPI PAIMANA tracked
  sources: SourceRef[];
  lastVerified: string;
}

export type SchemeKind = 'person' | 'place';
export type SchemeLevel = 'central' | 'haryana' | 'rajasthan';
export type SchemeCategory =
  | 'health'
  | 'women_child'
  | 'farmers'
  | 'housing_energy'
  | 'education_youth'
  | 'pension_social'
  | 'business_jobs'
  | 'area_infra';

export interface SchemeEligibilityRules {
  states: StateId[]; // ['haryana', 'rajasthan'] for central
  minAge?: number;
  maxAge?: number;
  genders?: ('female' | 'male' | 'any')[];
  maxAnnualIncomeLakh?: number; // e.g. 1.8 for ₹1.8 lakh, undefined = no strict income cap
  occupations?: ('farmer' | 'student' | 'worker_artisan' | 'business_vendor' | 'homemaker' | 'salaried' | 'senior_retired' | 'any')[];
  socialCategories?: ('general' | 'obc' | 'sc' | 'st' | 'ews' | 'any')[];
  requiresGirlChild?: boolean;
  requiresDisability?: boolean;
  requiresBplOrRation?: boolean;
}

export interface OfficialDataRow {
  label: LocalizedText;
  rewariValue?: LocalizedText;
  jaipurValue?: LocalizedText;
  progressPct?: number;
}

export interface CivicScheme {
  id: string;
  kind: SchemeKind;
  level: SchemeLevel;
  category: SchemeCategory;
  name: LocalizedText;
  shortBenefit: LocalizedText;
  plainExplanation: LocalizedText;
  eligibilitySummary: LocalizedText;
  rules: SchemeEligibilityRules;
  stateIdRail?: LocalizedText; // e.g. "Parivar Pehchan Patra (PPP) + Antyodaya Saral"
  documents: LocalizedText[];
  whereToApply: LocalizedText;
  applyUrl: string;
  mySchemeUrl?: string;
  // For place schemes:
  districtCoverage?: {
    districtId: DistrictId;
    metricLabel: LocalizedText;
    metricValue: LocalizedText;
    statusSummary: LocalizedText;
  }[];
  officialDataSnapshot?: {
    asOf: string;
    portalName: LocalizedText;
    rows: OfficialDataRow[];
    footnote: LocalizedText;
  };
  sources: SourceRef[];
  lastVerified: string;
}

export interface EligibilityProfile {
  state: StateId | '';
  age: number | '';
  gender: 'female' | 'male' | 'other' | '';
  category: 'general' | 'obc' | 'sc' | 'st' | 'ews' | '';
  annualIncomeLakh: 'under_1' | '1_to_1.8' | '1.8_to_3' | '3_to_8' | 'above_8' | '';
  occupation:
    | 'farmer'
    | 'student'
    | 'worker_artisan'
    | 'business_vendor'
    | 'homemaker'
    | 'salaried'
    | 'senior_retired'
    | '';
  hasGirlChild: boolean;
  hasDisability: boolean;
}

export type AssemblyItemType =
  | 'starred_question'
  | 'unstarred_question'
  | 'calling_attention'
  | 'zero_hour'
  | 'budget_statement'
  | 'assembly_debate';

export interface AssemblyItem {
  id: string;
  assembly: 'Haryana Vidhan Sabha' | 'Rajasthan Vidhan Sabha';
  stateId: StateId;
  session: LocalizedText;
  type: AssemblyItemType;
  date: string; // YYYY-MM-DD
  mlaId?: string;
  askedBy: LocalizedText;
  askedByMeta: LocalizedText;
  answeredBy: LocalizedText;
  answeredByRole: LocalizedText;
  department: LocalizedText;
  topic: 'roads_urban' | 'water_drainage' | 'health' | 'welfare_jobs' | 'governance_boundaries';
  title: LocalizedText;
  summary: LocalizedText;
  govtAnswerGist: LocalizedText;
  whyItMatters: LocalizedText;
  keyFacts?: LocalizedText[];
  relatedProjectIds?: string[];
  relatedSchemeIds?: string[];
  geoTags: {
    districts: DistrictId[];
    assemblyIds: string[];
    places?: string[];
  };
  relevanceScore: number;
  relevanceReason: LocalizedText;
  sources: SourceRef[];
  lastVerified: string;
}

export interface LocalFundWork {
  id: string;
  fundType: 'MPLADS' | 'MLALADS';
  title: LocalizedText;
  recommendedBy: LocalizedText;
  constituencyLabel: LocalizedText;
  districtId: DistrictId;
  assemblyId: string;
  lokSabhaId: string;
  category: 'water_ro' | 'school_library' | 'street_lights' | 'community_center' | 'drainage_lanes' | 'health_park';
  costLakh: number; // ₹ in Lakhs (e.g., 18.5 = ₹18.5 Lakh)
  status: 'completed' | 'in_progress' | 'sanctioned';
  locationDetail: LocalizedText;
  citizenBenefit: LocalizedText;
  portalSource: SourceRef;
  lastVerified: string;
}

export type TenderBusinessTier = 'msme_gem' | 'mid_contractor' | 'large_epc';
export type TenderSector =
  | 'solar_energy'
  | 'it_smart_tech'
  | 'medical_supply'
  | 'water_sanitation'
  | 'industrial_parks'
  | 'rail_metro_civil';

export interface BusinessTender {
  id: string;
  title: LocalizedText;
  authority: string;
  authorityFull: LocalizedText;
  districtId: DistrictId;
  sector: TenderSector;
  businessTier: TenderBusinessTier;
  stage: 'open_now' | 'pre_bid' | 'upcoming_pipeline';
  estimatedValueCr: number; // e.g., 0.45 = ₹45 Lakh, 12.5 = ₹12.5 Cr
  bidDeadlineOrWindow: LocalizedText;
  plainOpportunity: LocalizedText;
  whoCanBid: LocalizedText;
  prepChecklist: LocalizedText[];
  portalName: string;
  portalUrl: string;
  relatedProjectId?: string;
  lastVerified: string;
}

export interface GrievanceChannel {
  id: string;
  scope: 'haryana' | 'rajasthan' | 'central';
  issueType: LocalizedText;
  portalName: LocalizedText;
  helplineNumber?: string;
  howItWorks: LocalizedText;
  officialUrl: string;
}

export type ActiveTab =
  | 'home'
  | 'parliament'
  | 'assembly'
  | 'projects'
  | 'schemes'
  | 'area_schemes'
  | 'tenders';
