import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  counties,
  universities,
  accommodationAreas,
  users,
  properties,
  savedProperties,
  inquiries,
  reviews,
  reports,
  auditLogs
} from './schema.ts';
import { normalizeAssetUrl } from '../campus-connect/utils/assetUrl.ts';
import {
  KENYA_COUNTIES,
  KENYA_UNIVERSITIES
} from '../campus-connect/data/kenyaUniversities.ts';
import {
  INITIAL_USERS,
  INITIAL_PROPERTIES,
  INITIAL_REVIEWS,
  INITIAL_INQUIRIES,
  INITIAL_REPORTS,
  INITIAL_AUDIT_LOGS
} from './seedData.ts';

let seedCompleted = false;
let seedPromise: Promise<void> | null = null;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function migrateLegacyImageUrls(): Promise<void> {
  const existingUnis = await db
    .select({ id: universities.id, imageUrl: universities.imageUrl })
    .from(universities);
  for (const u of existingUnis) {
    if (u.imageUrl && u.imageUrl.includes('/src/assets/images/')) {
      const normalized = normalizeAssetUrl(u.imageUrl);
      if (normalized && normalized !== u.imageUrl) {
        await db
          .update(universities)
          .set({ imageUrl: normalized })
          .where(eq(universities.id, u.id));
      }
    }
  }

  const existingProps = await db
    .select({ id: properties.id, imagesJson: properties.imagesJson })
    .from(properties);
  for (const p of existingProps) {
    const imgs = p.imagesJson || [];
    if (imgs.some((img) => img.url && img.url.includes('/src/assets/images/'))) {
      const updatedImgs = imgs.map((img) => ({
        ...img,
        url: normalizeAssetUrl(img.url) || img.url
      }));
      await db
        .update(properties)
        .set({ imagesJson: updatedImgs })
        .where(eq(properties.id, p.id));
    }
  }
}

async function syncLegacyAdminContact(): Promise<void> {
  const existingAdmin = await db
    .select({ uid: users.uid, email: users.email, phoneNumber: users.phoneNumber })
    .from(users)
    .where(eq(users.uid, 'usr-admin-1'))
    .limit(1);

  if (existingAdmin[0] && existingAdmin[0].email === 'compliance@campusstay.co.ke') {
    await db
      .update(users)
      .set({
        email: 'jacksonkipchumba001@gmail.com',
        fullName: 'CampusStay Trust & Safety Desk',
        phoneNumber: '+254706181466'
      })
      .where(eq(users.uid, 'usr-admin-1'));
  }
}

async function runSeed(): Promise<void> {
  const existingUnis = await db.select({ id: universities.id }).from(universities).limit(1);
  if (existingUnis.length > 0) {
    await Promise.all([migrateLegacyImageUrls(), syncLegacyAdminContact()]);
    seedCompleted = true;
    return;
  }

  // 1. Seed all 47 Kenyan counties
  await db
    .insert(counties)
    .values(
      KENYA_COUNTIES.map((name) => ({
        name,
        slug: toSlug(name),
        region: 'Kenya'
      }))
    )
    .onConflictDoNothing();

  const countyRows = await db.select().from(counties);
  const countyIdByName = new Map(countyRows.map((c) => [c.name.toLowerCase(), c.id]));

  // 2. Seed all universities
  await db
    .insert(universities)
    .values(
      KENYA_UNIVERSITIES.map((u) => ({
        id: u.id,
        name: u.name,
        shortName: u.shortName,
        slug: u.slug,
        countyId: countyIdByName.get(u.county.toLowerCase()) ?? null,
        county: u.county,
        city: u.city,
        website: u.website,
        imageUrl: u.imageUrl ?? null,
        description: u.description ?? null,
        establishedYear: u.establishedYear ?? null,
        studentPopulation: u.studentPopulation ?? null,
        campusesJson: u.campuses
      }))
    )
    .onConflictDoNothing();

  // 3. Seed accommodation areas per university
  const areaRows = KENYA_UNIVERSITIES.flatMap((u) =>
    (u.accommodationAreas || []).map((a) => ({
      universityId: u.id,
      name: a.name,
      distanceMeters: a.distanceMeters,
      walkingMinutes: a.walkingMinutes,
      minRent: a.minRent,
      maxRent: a.maxRent,
      popularTypesJson: a.popularTypes
    }))
  );

  for (let i = 0; i < areaRows.length; i += 60) {
    await db.insert(accommodationAreas).values(areaRows.slice(i, i + 60)).onConflictDoNothing();
  }

  // 4. Seed initial users
  await db
    .insert(users)
    .values(
      INITIAL_USERS.map((u) => ({
        uid: u.id,
        email: u.email,
        fullName: u.fullName,
        phoneNumber: u.phoneNumber ?? null,
        role: u.role,
        avatarUrl: u.avatarUrl ?? null,
        university: u.university ?? null,
        studentId: u.studentId ?? null,
        courseOfStudy: u.courseOfStudy ?? null,
        isVerified: u.isVerified,
        kycStatus: u.kycStatus,
        kycDocumentUrl: u.kycDocumentUrl ?? null,
        createdAt: new Date(u.createdAt)
      }))
    )
    .onConflictDoNothing();

  // 5. Seed flagship + generated properties in chunks
  const propertyRows = INITIAL_PROPERTIES.map((p) => ({
    id: p.id,
    landlordUid: p.landlordId,
    landlordName: p.landlordName,
    landlordPhone: p.landlordPhone,
    landlordEmail: p.landlordEmail,
    landlordVerified: p.landlordVerified,
    title: p.title,
    description: p.description,
    propertyType: p.propertyType,
    address: p.address,
    city: p.city,
    neighborhood: p.neighborhood,
    county: p.county,
    latitude: p.latitude,
    longitude: p.longitude,
    nearestUniversityId: p.nearestUniversityId,
    nearestUniversityName: p.nearestUniversityName,
    nearestCampusId: p.nearestCampusId,
    nearestCampusName: p.nearestCampusName,
    distanceToCampusMeters: p.distanceToCampusMeters,
    walkingMinutes: p.walkingMinutes,
    pricePerMonth: p.pricePerMonth,
    currency: p.currency,
    deposit: p.deposit,
    availableFrom: p.availableFrom ?? null,
    isAvailable: p.isAvailable,
    isVerified: p.isVerified,
    isFeatured: p.isFeatured,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    maxOccupants: p.maxOccupants,
    ratingAverage: p.ratingAverage,
    reviewsCount: p.reviewsCount,
    viewsCount: p.viewsCount,
    inquiriesCount: p.inquiriesCount,
    lastConfirmedAt: new Date(p.lastConfirmedAt),
    imagesJson: p.images,
    amenitiesJson: p.amenities,
    createdAt: new Date(p.createdAt),
    updatedAt: new Date(p.updatedAt)
  }));

  for (let i = 0; i < propertyRows.length; i += 40) {
    await db.insert(properties).values(propertyRows.slice(i, i + 40)).onConflictDoNothing();
  }

  // 6. Seed reviews, inquiries, saved properties, reports, and audit logs
  await db
    .insert(reviews)
    .values(
      INITIAL_REVIEWS.map((r) => ({
        id: r.id,
        propertyId: r.propertyId,
        studentUid: r.studentId,
        studentName: r.studentName,
        studentAvatar: r.studentAvatar ?? null,
        rating: r.rating,
        cleanlinessRating: r.cleanlinessRating ?? null,
        securityRating: r.securityRating ?? null,
        landlordRating: r.landlordRating ?? null,
        comment: r.comment,
        verifiedStay: r.verifiedStay,
        createdAt: new Date(r.createdAt)
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(inquiries)
    .values(
      INITIAL_INQUIRIES.map((inq) => ({
        id: inq.id,
        propertyId: inq.propertyId,
        propertyTitle: inq.propertyTitle,
        studentUid: inq.studentId,
        studentName: inq.studentName,
        studentEmail: inq.studentEmail,
        studentPhone: inq.studentPhone ?? null,
        landlordUid: inq.landlordId,
        status: inq.status,
        moveInDate: inq.moveInDate ?? null,
        monthlyRent: inq.monthlyRent,
        depositAmount: inq.depositAmount ?? null,
        message: inq.message,
        landlordResponse: inq.landlordResponse ?? null,
        respondedAt: inq.respondedAt ? new Date(inq.respondedAt) : null,
        createdAt: new Date(inq.createdAt)
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(savedProperties)
    .values([
      { userUid: 'usr-student-1', propertyId: 'prop-strathmore-heights' },
      { userUid: 'usr-student-1', propertyId: 'prop-uon-parklands-balcony' },
      { userUid: 'usr-student-2', propertyId: 'prop-uon-parklands-balcony' }
    ])
    .onConflictDoNothing();

  await db
    .insert(reports)
    .values(
      INITIAL_REPORTS.map((rep) => ({
        id: rep.id,
        reporterUid: rep.reporterId,
        reporterName: rep.reporterName,
        targetType: rep.targetType,
        targetId: rep.targetId,
        targetTitle: rep.targetTitle,
        reason: rep.reason,
        description: rep.description,
        status: rep.status,
        moderatorNotes: rep.moderatorNotes ?? null,
        reviewedAt: rep.reviewedAt ? new Date(rep.reviewedAt) : null,
        createdAt: new Date(rep.createdAt)
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(auditLogs)
    .values(
      INITIAL_AUDIT_LOGS.map((log) => ({
        id: log.id,
        actorUid: log.actorId,
        actorName: log.actorName,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        details: log.details,
        timestamp: new Date(log.timestamp)
      }))
    )
    .onConflictDoNothing();

  seedCompleted = true;
}

export async function ensureSeeded(): Promise<void> {
  if (seedCompleted) return;
  if (!seedPromise) {
    seedPromise = runSeed().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}
