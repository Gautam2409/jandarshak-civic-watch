import { AssemblyItem, CivicProject, Locality, ParliamentaryItem } from '../types/civic';

/**
 * Checks whether a Parliamentary record matches the user's selected Constituency, District, or Sub-locality.
 */
export function matchesLocalityParliament(item: ParliamentaryItem, locality: Locality): boolean {
  const mpIds = locality.allMpIds?.length ? locality.allMpIds : [locality.mpId];
  const lsIds = locality.allLokSabhaIds?.length ? locality.allLokSabhaIds : [locality.lokSabhaId];

  if (item.memberId && mpIds.includes(item.memberId)) return true;
  if (locality.selectionKind === 'locality' && item.geoTags.assemblyIds?.includes(locality.assemblyId)) {
    return true;
  }
  if (item.geoTags.lokSabhaIds?.some((id) => lsIds.includes(id))) return true;
  if (locality.selectionKind === 'district' && item.geoTags.districts.includes(locality.districtId)) {
    return true;
  }
  return false;
}

/**
 * Checks whether a State Legislative Assembly record matches the user's selected Constituency, District, or Sub-locality.
 */
export function matchesLocalityAssembly(item: AssemblyItem, locality: Locality): boolean {
  const mlaIds = locality.allMlaIds?.length ? locality.allMlaIds : [locality.mlaId];
  if (locality.selectionKind === 'locality') {
    if (item.mlaId && item.mlaId === locality.mlaId) return true;
    if (item.geoTags.assemblyIds.includes(locality.assemblyId)) return true;
    return false;
  }
  if (item.mlaId && mlaIds.includes(item.mlaId)) return true;
  if (item.geoTags.districts.includes(locality.districtId)) return true;
  if (item.geoTags.assemblyIds.includes(locality.assemblyId)) return true;
  return false;
}

/**
 * Checks whether an infrastructure project serves the user's selected Constituency, District, or Sub-locality.
 */
export function matchesLocalityProject(proj: CivicProject, locality: Locality): boolean {
  const lsIds = locality.allLokSabhaIds?.length ? locality.allLokSabhaIds : [locality.lokSabhaId];
  if (locality.selectionKind === 'locality') {
    if (proj.assemblyIds?.includes(locality.assemblyId)) return true;
    if (proj.districtId === locality.districtId && proj.lokSabhaIds?.includes(locality.lokSabhaId)) {
      return true;
    }
    return false;
  }
  if (locality.selectionKind === 'district' && proj.districtId === locality.districtId) return true;
  if (proj.lokSabhaIds?.some((id) => lsIds.includes(id))) return true;
  return false;
}
