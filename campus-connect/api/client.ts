/**
 * CampusStay API Client & County-Grouped University Accommodation Directory
 * Strictly scoped to CampusStay student accommodation discovery across all 47 Kenyan counties.
 */
import type {
  AccommodationArea,
  CountyUniversityEntry,
  CountyUniversityGroup,
  Property,
  PropertyFilterParams,
  University
} from '../../src/campus-connect/types.ts';
import {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES,
  UNIVERSITIES_BY_COUNTY,
  groupUniversitiesByCounty
} from '../../src/campus-connect/data/kenyaUniversities.ts';
import {
  campusStayApi,
  getAuthToken,
  setAuthToken
} from '../../src/campus-connect/api/client.ts';

export {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES,
  UNIVERSITIES_BY_COUNTY,
  groupUniversitiesByCounty,
  campusStayApi,
  getAuthToken,
  setAuthToken
};

export type {
  AccommodationArea,
  CountyUniversityEntry,
  CountyUniversityGroup,
  Property,
  PropertyFilterParams,
  University
};

export function getCountyUniversities(county: string): CountyUniversityEntry[] {
  const group = UNIVERSITIES_BY_COUNTY[county];
  return group ? group.universities : [];
}

export function getAreasForUniversity(universityId: string): AccommodationArea[] {
  const uni = KENYA_UNIVERSITIES.find((u) => u.id === universityId);
  return uni?.accommodationAreas || [];
}

export default campusStayApi;
