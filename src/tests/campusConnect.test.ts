import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WelcomeHero } from '../campus-connect/components/WelcomeHero.tsx';
import {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES,
  UNIVERSITIES_BY_COUNTY,
  buildAllCampusAreaProperties,
  filterUniversitiesByCountyAndQuery,
  getCountyDirectorySummary
} from '../campus-connect/data/kenyaUniversities.ts';
import {
  UNIVERSITIES_BY_COUNTY as ROOT_UNIVERSITIES_BY_COUNTY,
  KENYA_COUNTIES as ROOT_KENYA_COUNTIES,
  campusStayApi,
  getCountyUniversities,
  getAreasForUniversity,
  setAuthToken,
  getAuthToken
} from '../../campus-connect/api/client.ts';
import { INITIAL_PROPERTIES, INITIAL_USERS } from '../db/seedData.ts';

test('CampusStay: All 47 Kenyan Counties, Universities & Accommodation Areas Covered', () => {
  assert.equal(KENYA_COUNTIES.length, 47);
  assert.equal(ROOT_KENYA_COUNTIES.length, 47);
  assert.ok(
    KENYA_UNIVERSITIES.length >= 47,
    `Expected >= 47 universities across 47 counties, got ${KENYA_UNIVERSITIES.length}`
  );

  const coveredCounties = new Set(KENYA_UNIVERSITIES.map((u) => u.county));
  for (const county of KENYA_COUNTIES) {
    assert.ok(coveredCounties.has(county), `Missing university coverage for ${county} County`);
    assert.ok(UNIVERSITIES_BY_COUNTY[county], `Missing UNIVERSITIES_BY_COUNTY group for ${county}`);
    assert.ok(
      ROOT_UNIVERSITIES_BY_COUNTY[county]?.universities.length >= 1,
      `Missing root client UNIVERSITIES_BY_COUNTY entries for ${county}`
    );
  }

  for (const uni of KENYA_UNIVERSITIES) {
    assert.ok(
      uni.imageUrl && uni.imageUrl.includes('/uni_'),
      `${uni.name} must have a university campus photo`
    );
    assert.ok(
      uni.accommodationAreas && uni.accommodationAreas.length >= 3,
      `${uni.name} must list at least 3 surrounding accommodation areas`
    );
    for (const area of uni.accommodationAreas) {
      assert.ok(area.name.trim().length > 0, `${uni.name} has unnamed accommodation area`);
      assert.ok(area.maxRent >= area.minRent && area.minRent > 0, `Invalid rent range in ${area.name}`);
      assert.ok(area.walkingMinutes > 0, `Invalid walkingMinutes in ${area.name}`);
      assert.ok(area.popularTypes.length >= 1, `Missing popularTypes in ${area.name}`);
    }
  }

  const summary = getCountyDirectorySummary(KENYA_UNIVERSITIES);
  assert.equal(summary.length, 47);
  assert.ok(summary.every((s) => s.universityCount >= 1 && s.areaCount >= 3));
});

test('CampusStay: Root campus-connect/api/client.ts Helpers & Filtering', () => {
  const kiambuUnis = getCountyUniversities('Kiambu');
  assert.ok(kiambuUnis.some((u) => u.shortName === 'JKUAT'));
  assert.ok(kiambuUnis.some((u) => u.shortName === 'KU'));

  const jkuatAreas = getAreasForUniversity('u-jkuat');
  assert.ok(jkuatAreas.length >= 3);
  assert.ok(jkuatAreas.some((a) => a.name.toLowerCase().includes('gate c')));

  const mombasaUnis = filterUniversitiesByCountyAndQuery(KENYA_UNIVERSITIES, 'Mombasa');
  assert.ok(mombasaUnis.some((u) => u.shortName === 'TUM'));

  const areaSearch = filterUniversitiesByCountyAndQuery(KENYA_UNIVERSITIES, 'all', 'Ndagani');
  assert.ok(areaSearch.some((u) => u.shortName === 'Chuka'));

  assert.ok(typeof campusStayApi.getProperties === 'function');
  assert.ok(typeof campusStayApi.getUniversitiesByCounty === 'function');
  assert.ok(typeof campusStayApi.getMe === 'function');

  setAuthToken('test-firebase-token');
  assert.equal(getAuthToken(), 'test-firebase-token');
  setAuthToken(null);
  assert.equal(getAuthToken(), null);
});

test('CampusStay: Seeded Area Properties Use Real Campus Photos & Accurate KES Pricing', () => {
  const generated = buildAllCampusAreaProperties(KENYA_UNIVERSITIES, INITIAL_PROPERTIES.slice(0, 6));
  assert.ok(generated.length >= 150, `Expected 150+ generated area stays, got ${generated.length}`);
  assert.ok(INITIAL_PROPERTIES.length >= 150);

  for (const prop of INITIAL_PROPERTIES.slice(0, 35)) {
    const primary = prop.images.find((i) => i.isPrimary) || prop.images[0];
    assert.ok(
      primary?.url.includes('/uni_'),
      `Expected university campus photo on ${prop.title}, got ${primary?.url}`
    );
    assert.ok(prop.images.length >= 2, `${prop.title} must include both campus photo and interior photo`);
    assert.equal(prop.currency, 'KES');
    assert.ok(prop.county && prop.county.length > 0, `${prop.title} must specify a county`);
    assert.ok(prop.neighborhood && prop.neighborhood.length > 0, `${prop.title} must specify neighborhood/area`);
  }
});

test('CampusStay: Homepage and catalog photos resolve to published files', () => {
  const homeMarkup = renderToStaticMarkup(createElement(WelcomeHero, {
    universities: KENYA_UNIVERSITIES,
    onBrowseExplore: () => {}
  }));
  const homepageImages = Array.from(
    homeMarkup.matchAll(/<(?:img|image)\b[^>]+\b(?:src|href)="([^"]+)"/g),
    ([, imageUrl]) => imageUrl
  );
  assert.ok(homepageImages.length > 0);

  const imageUrls = new Set([
    ...homepageImages,
    ...KENYA_UNIVERSITIES.map((university) => university.imageUrl),
    ...INITIAL_PROPERTIES.flatMap((property) => property.images.map((image) => image.url))
  ]);
  for (const imageUrl of imageUrls) {
    assert.ok(imageUrl?.startsWith('/assets/images/'), `Not a published photo URL: ${imageUrl}`);
    assert.ok(existsSync(new URL(`../../public${imageUrl}`, import.meta.url)), `Missing photo: ${imageUrl}`);
  }
});
