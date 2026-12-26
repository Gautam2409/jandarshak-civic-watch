import { AssemblyItem, CivicProject, Locality, ParliamentaryItem } from '../types/civic';

/**
 * Checks whether a Parliamentary record specifically matches the user's selected locality
 * (by Assembly Constituency, Lok Sabha Constituency, or their MP).
 */
export function matchesLocalityParliament(item: ParliamentaryItem, locality: Locality): boolean {
  if (item.memberId && item.memberId === locality.mpId) return true;
  if (item.geoTags.assemblyIds?.includes(locality.assemblyId)) return true;
  if (item.geoTags.lokSabhaIds?.includes(locality.lokSabhaId)) return true;
  return false;
}

/**
 * Checks whether a State Legislative Assembly (Vidhan Sabha) record specifically matches
 * the user's selected locality (by Assembly Constituency or their MLA).
 */
export function matchesLocalityAssembly(item: AssemblyItem, locality: Locality): boolean {
  if (item.mlaId && item.mlaId === locality.mlaId) return true;
  if (item.geoTags.assemblyIds.includes(locality.assemblyId)) return true;
  return false;
}

/**
 * Checks whether a public infrastructure project specifically serves the user's selected locality
 * (by Assembly Constituency, or Lok Sabha Constituency within the same district).
 */
export function matchesLocalityProject(proj: CivicProject, locality: Locality): boolean {
  if (proj.assemblyIds?.includes(locality.assemblyId)) return true;
  if (proj.districtId === locality.districtId && proj.lokSabhaIds?.includes(locality.lokSabhaId)) {
    return true;
  }
  return false;
}
