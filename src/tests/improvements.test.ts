import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { getDefaultMoveInDate } from '../campus-connect/utils/dateUtils.ts';
import {
  haversineDistanceMeters,
  calculateBearingRadians,
  projectToRadarOffset
} from '../campus-connect/utils/radarMath.ts';
import {
  parseUrlState,
  serializeUrlState,
  getDocumentTitle
} from '../campus-connect/utils/urlState.ts';
import {
  validateAndDetectUpload,
  resolveSafeUploadPath,
  MAX_UPLOAD_BYTES
} from '../campus-connect/server/utils/uploadValidation.ts';
import { isSafeHttpOrAssetUrl } from '../campus-connect/utils/assetUrl.ts';

test('dateUtils: computes dynamic future move-in date relative to base date', () => {
  const fixed = new Date(2026, 11, 24); // Dec 24, 2026
  assert.equal(getDefaultMoveInDate(0, fixed), '2026-12-24');
  assert.equal(getDefaultMoveInDate(7, fixed), '2026-12-31');
  assert.equal(getDefaultMoveInDate(10, fixed), '2027-01-03');
});

test('radarMath: haversine distance and compass bearing project accurately', () => {
  // Strathmore main campus gate approx (-1.3094, 36.8126)
  const originLat = -1.3094;
  const originLng = 36.8126;

  // ~500m due north
  const northLat = originLat + 0.0045;
  const northDist = haversineDistanceMeters(originLat, originLng, northLat, originLng);
  assert.ok(northDist > 450 && northDist < 550, `Expected ~500m north, got ${northDist}`);

  const northBearing = calculateBearingRadians(originLat, originLng, northLat, originLng);
  assert.ok(northBearing < 0.05 || northBearing > Math.PI * 2 - 0.05);

  const northPt = projectToRadarOffset(originLat, originLng, northLat, originLng);
  assert.equal(northPt.clamped, false);
  assert.ok(Math.abs(northPt.x) <= 2);
  assert.ok(northPt.y < -40, 'North should project to negative Y on screen');

  // Far point due east should clamp to outer ring
  const farEast = projectToRadarOffset(originLat, originLng, originLat, originLng + 0.05);
  assert.equal(farEast.clamped, true);
  assert.ok(farEast.x > 170);
  assert.ok(Math.abs(farEast.y) <= 2);
});

test('urlState: parses, validates, and serializes routes & filters cleanly', () => {
  const qs = serializeUrlState({
    tab: 'explore',
    viewMode: 'map',
    propertyId: 'prop-strathmore-heights',
    filters: {
      universityId: 'u-strathmore',
      county: 'Nairobi',
      propertyType: 'studio',
      maxPrice: 15000,
      verifiedOnly: true,
      availableOnly: true,
      searchQuery: 'Madaraka',
      sortBy: 'price_asc',
      amenities: ['wifi', 'security']
    }
  });

  const parsed = parseUrlState(qs);
  assert.equal(parsed.tab, 'explore');
  assert.equal(parsed.viewMode, 'map');
  assert.equal(parsed.propertyId, 'prop-strathmore-heights');
  assert.equal(parsed.filters.universityId, 'u-strathmore');
  assert.equal(parsed.filters.county, 'Nairobi');
  assert.equal(parsed.filters.propertyType, 'studio');
  assert.equal(parsed.filters.maxPrice, 15000);
  assert.equal(parsed.filters.verifiedOnly, true);
  assert.equal(parsed.filters.availableOnly, true);
  assert.equal(parsed.filters.searchQuery, 'Madaraka');
  assert.equal(parsed.filters.sortBy, 'price_asc');
  assert.deepEqual(parsed.filters.amenities, ['wifi', 'security']);

  // Reject unsafe/invalid values
  const invalid = parseUrlState('?tab=evil&view=hack&type=castle&property=../secret&resetToken=short');
  assert.equal(invalid.tab, 'home');
  assert.equal(invalid.viewMode, 'scenes');
  assert.equal(invalid.filters.propertyType, 'all');
  assert.equal(invalid.propertyId, null);
  assert.equal(invalid.resetToken, null);

  assert.equal(getDocumentTitle('explore'), 'Explore Verified Student Housing | CampusStay');
  assert.equal(getDocumentTitle('explore', 'Ole Sangale Suites'), 'Ole Sangale Suites | CampusStay');
});

test('uploadValidation: enforces magic bytes, MIME match, size cap, and path confinement', () => {
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const jpgHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const webpHeader = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(4)]);
  const pdfHeader = Buffer.from('%PDF-1.7\n%test');
  const htmlFake = Buffer.from('<script>alert(1)</script>');

  assert.equal(validateAndDetectUpload(pngHeader, 'image/png', 'image').ok, true);
  assert.equal(validateAndDetectUpload(jpgHeader, 'image/jpeg', 'image').ok, true);
  assert.equal(validateAndDetectUpload(webpHeader, 'image/webp', 'image').ok, true);
  assert.equal(validateAndDetectUpload(pdfHeader, 'application/pdf', 'kyc').ok, true);

  // PDF rejected for property images
  assert.equal(validateAndDetectUpload(pdfHeader, 'application/pdf', 'image').ok, false);
  // Spoofed SVG/HTML rejected
  assert.equal(validateAndDetectUpload(htmlFake, 'image/png', 'image').ok, false);
  assert.equal(validateAndDetectUpload(htmlFake, 'image/svg+xml', 'image').ok, false);
  // MIME mismatch rejected
  assert.equal(validateAndDetectUpload(pngHeader, 'image/jpeg', 'image').ok, false);
  // Oversized rejected
  const huge = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
  assert.equal(validateAndDetectUpload(huge, 'image/png', 'image').ok, false);

  const baseDir = path.resolve('/tmp/campusstay-uploads');
  const safeName = 'a'.repeat(32) + '.png';
  assert.equal(resolveSafeUploadPath(baseDir, safeName), path.join(baseDir, safeName));
  assert.equal(resolveSafeUploadPath(baseDir, '../' + safeName), null);
  assert.equal(resolveSafeUploadPath(baseDir, 'nothex.png'), null);
  assert.equal(resolveSafeUploadPath(baseDir, 'a'.repeat(32) + '.svg'), null);
});

test('assetUrl: permits safe uploaded image API paths and blocks traversal', () => {
  assert.equal(
    isSafeHttpOrAssetUrl(`/api/v1/uploads/images/${'a'.repeat(32)}.jpg`),
    true
  );
  assert.equal(
    isSafeHttpOrAssetUrl('/api/v1/uploads/images/../../secret.env'),
    false
  );
});
