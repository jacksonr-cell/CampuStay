import { and, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  universities,
  accommodationAreas,
  properties,
  savedProperties,
  inquiries,
  reviews,
  reports,
  auditLogs
} from './schema.ts';
import { ensureSeeded } from './seed.ts';
import { getAllUsers, getUserByUid } from './users.ts';
import type {
  AccommodationArea,
  AccommodationBooking,
  AuditLog,
  BookingStatus,
  Property,
  PropertyFilterParams,
  PropertyReview,
  PropertyType,
  Report,
  ReportReason,
  ReportStatus,
  University,
  User
} from '../campus-connect/types.ts';
import { UNIVERSITY_CAMPUS_IMAGES } from '../campus-connect/data/kenyaUniversities.ts';
import { isSafeHttpOrAssetUrl, normalizeAssetUrl } from '../campus-connect/utils/assetUrl.ts';

function mapRowToProperty(row: typeof properties.$inferSelect): Property {
  return {
    id: row.id,
    landlordId: row.landlordUid,
    landlordName: row.landlordName,
    landlordPhone: row.landlordPhone,
    landlordEmail: row.landlordEmail,
    landlordVerified: row.landlordVerified,
    title: row.title,
    description: row.description,
    propertyType: row.propertyType as PropertyType,
    address: row.address,
    city: row.city,
    neighborhood: row.neighborhood,
    county: row.county,
    latitude: row.latitude,
    longitude: row.longitude,
    nearestUniversityId: row.nearestUniversityId,
    nearestUniversityName: row.nearestUniversityName,
    nearestCampusId: row.nearestCampusId,
    nearestCampusName: row.nearestCampusName,
    distanceToCampusMeters: row.distanceToCampusMeters,
    walkingMinutes: row.walkingMinutes,
    pricePerMonth: row.pricePerMonth,
    currency: row.currency,
    deposit: row.deposit,
    availableFrom: row.availableFrom ?? undefined,
    isAvailable: row.isAvailable,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    maxOccupants: row.maxOccupants,
    ratingAverage: row.ratingAverage,
    reviewsCount: row.reviewsCount,
    viewsCount: row.viewsCount,
    inquiriesCount: row.inquiriesCount,
    lastConfirmedAt: row.lastConfirmedAt.toISOString(),
    images: (row.imagesJson || []).map((img) => ({
      ...img,
      url: normalizeAssetUrl(img.url) || img.url
    })),
    amenities: row.amenitiesJson || [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

function mapRowToReview(row: typeof reviews.$inferSelect): PropertyReview {
  return {
    id: row.id,
    propertyId: row.propertyId,
    studentId: row.studentUid,
    studentName: row.studentName,
    studentAvatar: row.studentAvatar ?? undefined,
    rating: row.rating,
    cleanlinessRating: row.cleanlinessRating ?? undefined,
    securityRating: row.securityRating ?? undefined,
    landlordRating: row.landlordRating ?? undefined,
    comment: row.comment,
    verifiedStay: row.verifiedStay,
    createdAt: row.createdAt.toISOString()
  };
}

function mapRowToInquiry(row: typeof inquiries.$inferSelect): AccommodationBooking {
  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyTitle: row.propertyTitle,
    studentId: row.studentUid,
    studentName: row.studentName,
    studentEmail: row.studentEmail,
    studentPhone: row.studentPhone ?? undefined,
    landlordId: row.landlordUid,
    status: row.status as BookingStatus,
    moveInDate: row.moveInDate ?? undefined,
    monthlyRent: row.monthlyRent,
    depositAmount: row.depositAmount ?? undefined,
    message: row.message,
    landlordResponse: row.landlordResponse ?? undefined,
    respondedAt: row.respondedAt ? row.respondedAt.toISOString() : undefined,
    createdAt: row.createdAt.toISOString()
  };
}

function mapRowToReport(row: typeof reports.$inferSelect): Report {
  return {
    id: row.id,
    reporterId: row.reporterUid,
    reporterName: row.reporterName,
    targetType: row.targetType === 'landlord' ? 'landlord' : 'property',
    targetId: row.targetId,
    targetTitle: row.targetTitle,
    reason: row.reason as ReportReason,
    description: row.description,
    status: row.status as ReportStatus,
    moderatorNotes: row.moderatorNotes ?? undefined,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : undefined,
    createdAt: row.createdAt.toISOString()
  };
}

function mapRowToAuditLog(row: typeof auditLogs.$inferSelect): AuditLog {
  return {
    id: row.id,
    actorId: row.actorUid,
    actorName: row.actorName,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    details: row.details,
    timestamp: row.timestamp.toISOString()
  };
}

async function recordAudit(entry: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
  await db.insert(auditLogs).values({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorUid: entry.actorId,
    actorName: entry.actorName,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    details: entry.details
  });
}

export const campusStayRepo = {
  // ── Universities & Areas ─────────────────────────────────────────────────
  async getUniversities(): Promise<University[]> {
    try {
      await ensureSeeded();
      const [uniRows, areaRows] = await Promise.all([
        db.select().from(universities),
        db.select().from(accommodationAreas)
      ]);

      const areasByUni = new Map<string, AccommodationArea[]>();
      for (const a of areaRows) {
        const list = areasByUni.get(a.universityId) || [];
        list.push({
          name: a.name,
          distanceMeters: a.distanceMeters,
          walkingMinutes: a.walkingMinutes,
          minRent: a.minRent,
          maxRent: a.maxRent,
          popularTypes: (a.popularTypesJson || ['bedsitter', 'studio']) as PropertyType[]
        });
        areasByUni.set(a.universityId, list);
      }

      return uniRows.map((u) => ({
        id: u.id,
        name: u.name,
        shortName: u.shortName,
        slug: u.slug,
        city: u.city,
        county: u.county,
        website: u.website,
        imageUrl: normalizeAssetUrl(u.imageUrl) ?? undefined,
        description: u.description ?? undefined,
        establishedYear: u.establishedYear ?? undefined,
        studentPopulation: u.studentPopulation ?? undefined,
        campuses: u.campusesJson || [],
        accommodationAreas: areasByUni.get(u.id) || []
      }));
    } catch (error) {
      throw new Error('Database query failed while loading universities', { cause: error });
    }
  },

  async getUniversity(idOrSlug: string): Promise<University | undefined> {
    const all = await this.getUniversities();
    return all.find((u) => u.id === idOrSlug || u.slug === idOrSlug);
  },

  // ── Properties & Filtering ───────────────────────────────────────────────
  async getProperties(
    filter: PropertyFilterParams & { includeUnverified?: boolean } = {}
  ): Promise<Property[]> {
    try {
      await ensureSeeded();
      const conditions = [];

      if (!filter.includeUnverified) {
        conditions.push(eq(properties.isVerified, true));
      }
      if (filter.universityId) {
        conditions.push(eq(properties.nearestUniversityId, filter.universityId));
      }
      if (filter.campusId) {
        conditions.push(eq(properties.nearestCampusId, filter.campusId));
      }
      if (filter.propertyType && filter.propertyType !== 'all') {
        conditions.push(eq(properties.propertyType, filter.propertyType));
      }
      if (filter.minPrice !== undefined) {
        conditions.push(gte(properties.pricePerMonth, filter.minPrice));
      }
      if (filter.maxPrice !== undefined) {
        conditions.push(lte(properties.pricePerMonth, filter.maxPrice));
      }
      if (filter.maxDistanceMeters !== undefined) {
        conditions.push(lte(properties.distanceToCampusMeters, filter.maxDistanceMeters));
      }
      if (filter.verifiedOnly) {
        conditions.push(eq(properties.isVerified, true));
      }
      if (filter.availableOnly) {
        conditions.push(eq(properties.isAvailable, true));
      }

      const rows =
        conditions.length > 0
          ? await db
              .select()
              .from(properties)
              .where(and(...conditions))
          : await db.select().from(properties);

      let result = rows.map(mapRowToProperty);

      if (filter.county && filter.county !== 'all') {
        const countyNeedle = filter.county.toLowerCase().trim();
        result = result.filter((p) => p.county.toLowerCase().trim() === countyNeedle);
      }

      if (filter.area && filter.area.trim()) {
        const areaNeedle = filter.area.toLowerCase().trim();
        result = result.filter(
          (p) =>
            p.neighborhood.toLowerCase().includes(areaNeedle) ||
            p.address.toLowerCase().includes(areaNeedle) ||
            p.title.toLowerCase().includes(areaNeedle)
        );
      }

      if (filter.city && filter.city.trim()) {
        const c = filter.city.toLowerCase().trim();
        result = result.filter(
          (p) =>
            p.city.toLowerCase().includes(c) ||
            p.neighborhood.toLowerCase().includes(c) ||
            p.county.toLowerCase().includes(c) ||
            p.address.toLowerCase().includes(c)
        );
      }

      if (filter.amenities && filter.amenities.length > 0) {
        result = result.filter((p) =>
          filter.amenities!.every((reqAmenity) => {
            const needle = reqAmenity.toLowerCase().replace(/[-_\s]/g, '');
            return p.amenities.some((a) => {
              const hay = `${a.name} ${a.category}`.toLowerCase().replace(/[-_\s]/g, '');
              return hay.includes(needle);
            });
          })
        );
      }

      if (filter.searchQuery && filter.searchQuery.trim()) {
        const q = filter.searchQuery.toLowerCase().trim();
        result = result.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.city.toLowerCase().includes(q) ||
            p.county.toLowerCase().includes(q) ||
            p.neighborhood.toLowerCase().includes(q) ||
            p.address.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.nearestUniversityName.toLowerCase().includes(q)
        );
      }

      switch (filter.sortBy) {
        case 'price_asc':
          result.sort((a, b) => a.pricePerMonth - b.pricePerMonth);
          break;
        case 'price_desc':
          result.sort((a, b) => b.pricePerMonth - a.pricePerMonth);
          break;
        case 'distance':
          result.sort((a, b) => a.distanceToCampusMeters - b.distanceToCampusMeters);
          break;
        case 'rating':
          result.sort((a, b) => b.ratingAverage - a.ratingAverage);
          break;
        case 'newest':
        default:
          result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          break;
      }

      return result;
    } catch (error) {
      throw new Error('Database query failed while filtering properties', { cause: error });
    }
  },

  async getLandlordProperties(landlordUid: string): Promise<Property[]> {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(properties)
        .where(eq(properties.landlordUid, landlordUid))
        .orderBy(desc(properties.createdAt));
      return rows.map(mapRowToProperty);
    } catch (error) {
      throw new Error('Database query failed while fetching landlord listings', { cause: error });
    }
  },

  async getPropertyById(id: string): Promise<Property | undefined> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
      if (rows.length === 0) return undefined;

      await db
        .update(properties)
        .set({ viewsCount: sql`${properties.viewsCount} + 1` })
        .where(eq(properties.id, id));

      const propReviews = await db
        .select()
        .from(reviews)
        .where(eq(reviews.propertyId, id))
        .orderBy(desc(reviews.createdAt));

      const mapped = mapRowToProperty(rows[0]);
      mapped.viewsCount += 1;
      mapped.reviews = propReviews.map(mapRowToReview);
      return mapped;
    } catch (error) {
      throw new Error('Database query failed while loading property detail', { cause: error });
    }
  },

  async createProperty(landlord: User, data: Record<string, any>): Promise<Property> {
    try {
      await ensureSeeded();
      const title = String(data.title || '').trim();
      const description = String(data.description || '').trim();
      const pricePerMonth = Number(data.pricePerMonth);
      const deposit = data.deposit !== undefined ? Number(data.deposit) : pricePerMonth;
      const distMeters = Number(data.distanceToCampusMeters ?? data.distanceMeters ?? 500);

      if (!title || title.length < 3) {
        throw new Error('Property title must be at least 3 characters.');
      }
      if (!Number.isFinite(pricePerMonth) || pricePerMonth <= 0) {
        throw new Error('Monthly rent must be a positive amount in KES.');
      }
      if (!Number.isFinite(deposit) || deposit < 0) {
        throw new Error('Deposit must be zero or a positive amount in KES.');
      }
      if (!Number.isFinite(distMeters) || distMeters < 0) {
        throw new Error('Distance to campus must be a non-negative number of meters.');
      }

      const allUnis = await this.getUniversities();
      const targetUniId = data.nearestUniversityId || data.universityId;
      const university = allUnis.find((u) => u.id === targetUniId) || allUnis[0];
      const targetCampusId = data.nearestCampusId || data.campusId;
      const campus = university.campuses.find((c) => c.id === targetCampusId) || university.campuses[0];

      const id = `prop-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const walkingMins = Number(data.walkingMinutes) || Math.max(1, Math.round(distMeters / 75));
      const now = new Date();
      const fallbackUrl = university.imageUrl || UNIVERSITY_CAMPUS_IMAGES.strathmore;

      const rawImages = Array.isArray(data.images) && data.images.length > 0
        ? data.images.map((img: any, idx: number) => {
            const candidateUrl = typeof img?.url === 'string' ? img.url.trim() : '';
            if (candidateUrl && !isSafeHttpOrAssetUrl(candidateUrl)) {
              throw new Error('Image URL must use a valid /images/ path or http(s) URL.');
            }
            return {
              id: img.id || `img-${Date.now()}-${idx}`,
              propertyId: id,
              url: candidateUrl || fallbackUrl,
              caption: String(img.caption || `${university.shortName} Campus Environs`).slice(0, 160),
              isPrimary: img.isPrimary ?? idx === 0,
              displayOrder: img.displayOrder ?? idx + 1
            };
          })
        : [
            {
              id: `img-${Date.now()}`,
              propertyId: id,
              url: fallbackUrl,
              caption: `${university.shortName} Campus Environs`,
              isPrimary: true,
              displayOrder: 1
            }
          ];

      const rawAmenities = Array.isArray(data.amenities) && data.amenities.length > 0
        ? data.amenities.map((am: any, idx: number) =>
            typeof am === 'string'
              ? {
                  id: `am-${Date.now()}-${idx}`,
                  propertyId: id,
                  name: am.replace(/_/g, ' '),
                  category: 'Convenience' as const
                }
              : am
          )
        : [
            { id: `am-${Date.now()}-1`, propertyId: id, name: '24/7 Security', category: 'Security' as const },
            { id: `am-${Date.now()}-2`, propertyId: id, name: 'Reliable Water Supply', category: 'Water' as const },
            { id: `am-${Date.now()}-3`, propertyId: id, name: 'WiFi Ready', category: 'Connectivity' as const }
          ];

      // Landlords cannot publish verified/live listings directly without admin review.
      const isVerified = landlord.role === 'admin';

      const [inserted] = await db
        .insert(properties)
        .values({
          id,
          landlordUid: landlord.id,
          landlordName: landlord.fullName,
          landlordPhone: landlord.phoneNumber || '+254 700 000 000',
          landlordEmail: landlord.email,
          landlordVerified: landlord.isVerified,
          title,
          description: description || 'Clean and secure student accommodation near campus.',
          propertyType: data.propertyType || 'studio',
          address: String(data.address || `${campus.name} environs`).trim(),
          city: String(data.city || campus.city).trim(),
          neighborhood: String(data.neighborhood || campus.name).trim(),
          county: String(data.county || university.county).trim(),
          latitude: Number(data.latitude) || campus.latitude + 0.002,
          longitude: Number(data.longitude) || campus.longitude + 0.002,
          nearestUniversityId: university.id,
          nearestUniversityName: university.name,
          nearestCampusId: campus.id,
          nearestCampusName: campus.name,
          distanceToCampusMeters: distMeters,
          walkingMinutes: walkingMins,
          pricePerMonth,
          currency: 'KES',
          deposit,
          availableFrom: data.availableFrom || now.toISOString().split('T')[0],
          isAvailable: true,
          isVerified,
          isFeatured: false,
          bedrooms: Math.max(1, Number(data.bedrooms) || 1),
          bathrooms: Math.max(1, Number(data.bathrooms) || 1),
          maxOccupants: Math.max(1, Number(data.maxOccupants) || 1),
          ratingAverage: 5.0,
          reviewsCount: 0,
          viewsCount: 1,
          inquiriesCount: 0,
          lastConfirmedAt: now,
          imagesJson: rawImages,
          amenitiesJson: rawAmenities,
          createdAt: now,
          updatedAt: now
        })
        .returning();

      await recordAudit({
        actorId: landlord.id,
        actorName: landlord.fullName,
        action: 'CREATE_PROPERTY',
        entityType: 'Property',
        entityId: id,
        details: `Submitted listing '${inserted.title}' for KES ${inserted.pricePerMonth}/mo (${
          isVerified ? 'verified' : 'pending admin review'
        }).`
      });

      return mapRowToProperty(inserted);
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('must be') || error.message.includes('Image URL'))
      ) {
        throw error;
      }
      throw new Error('Database insert failed while publishing property', { cause: error });
    }
  },

  async updateProperty(
    actorUid: string,
    propertyId: string,
    updates: Partial<Property>
  ): Promise<Property | null> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (rows.length === 0) return null;

      const current = rows[0];
      const actor = await getUserByUid(actorUid);
      if (actor?.role !== 'admin' && current.landlordUid !== actorUid) {
        throw new Error('Unauthorized: You can only edit your own listings.');
      }

      const ALLOWED_TYPES = new Set<PropertyType>([
        'hostel',
        'apartment',
        'studio',
        'shared_room',
        'private_room',
        'bedsitter'
      ]);

      let nextTitle = current.title;
      if (updates.title !== undefined) {
        const trimmedTitle = String(updates.title).trim();
        if (trimmedTitle.length < 3 || trimmedTitle.length > 160) {
          throw new Error('Property title must be between 3 and 160 characters.');
        }
        nextTitle = trimmedTitle;
      }

      let nextDescription = current.description;
      if (updates.description !== undefined) {
        nextDescription = String(updates.description).trim().slice(0, 5000);
      }

      let nextPropertyType = current.propertyType;
      if (updates.propertyType !== undefined) {
        const pt = String(updates.propertyType) as PropertyType;
        if (!ALLOWED_TYPES.has(pt)) {
          throw new Error('Invalid propertyType supplied.');
        }
        nextPropertyType = pt;
      }

      let nextPrice = current.pricePerMonth;
      if (updates.pricePerMonth !== undefined) {
        const parsedPrice = Number(updates.pricePerMonth);
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 5_000_000) {
          throw new Error('Monthly rent must be a positive amount in KES.');
        }
        nextPrice = Math.round(parsedPrice);
      }

      let nextDeposit = current.deposit;
      if (updates.deposit !== undefined) {
        const parsedDeposit = Number(updates.deposit);
        if (!Number.isFinite(parsedDeposit) || parsedDeposit < 0 || parsedDeposit > 10_000_000) {
          throw new Error('Deposit must be zero or a positive amount in KES.');
        }
        nextDeposit = Math.round(parsedDeposit);
      }

      const [updated] = await db
        .update(properties)
        .set({
          title: nextTitle,
          description: nextDescription,
          propertyType: nextPropertyType,
          pricePerMonth: nextPrice,
          deposit: nextDeposit,
          isAvailable:
            updates.isAvailable !== undefined ? Boolean(updates.isAvailable) : current.isAvailable,
          updatedAt: new Date()
        })
        .where(eq(properties.id, propertyId))
        .returning();

      await recordAudit({
        actorId: actorUid,
        actorName: actor?.fullName || 'Landlord',
        action: 'UPDATE_PROPERTY',
        entityType: 'Property',
        entityId: propertyId,
        details: `Updated listing parameters for '${updated.title}'.`
      });

      return mapRowToProperty(updated);
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.startsWith('Unauthorized') ||
          error.message.includes('must be') ||
          error.message.includes('Invalid'))
      ) {
        throw error;
      }
      throw new Error('Database update failed while modifying property', { cause: error });
    }
  },

  async confirmVacancy(
    actorUid: string,
    propertyId: string,
    isAvailable: boolean
  ): Promise<Property | null> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (rows.length === 0) return null;

      const current = rows[0];
      const actor = await getUserByUid(actorUid);
      if (actor?.role !== 'admin' && current.landlordUid !== actorUid) {
        throw new Error('Unauthorized: You can only confirm vacancy on your own listings.');
      }

      const now = new Date();
      const [updated] = await db
        .update(properties)
        .set({
          isAvailable,
          lastConfirmedAt: now,
          updatedAt: now
        })
        .where(eq(properties.id, propertyId))
        .returning();

      if (!updated) return null;

      await recordAudit({
        actorId: actorUid,
        actorName: actor?.fullName || updated.landlordName,
        action: 'CONFIRM_VACANCY_FRESHNESS',
        entityType: 'Property',
        entityId: propertyId,
        details: `Confirmed availability status as ${isAvailable ? 'VACANT & AVAILABLE' : 'OCCUPIED'}.`
      });

      return mapRowToProperty(updated);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Unauthorized')) throw error;
      throw new Error('Database update failed while confirming vacancy', { cause: error });
    }
  },

  async getPendingProperties(): Promise<Property[]> {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(properties)
        .where(eq(properties.isVerified, false))
        .orderBy(desc(properties.createdAt));
      return rows.map(mapRowToProperty);
    } catch (error) {
      throw new Error('Database query failed while loading pending properties', { cause: error });
    }
  },

  async verifyProperty(
    adminUid: string,
    propertyId: string,
    approved: boolean,
    notes?: string
  ): Promise<Property | null> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (rows.length === 0) return null;

      const now = new Date();
      const [updated] = await db
        .update(properties)
        .set({
          isVerified: approved,
          isAvailable: approved ? rows[0].isAvailable : false,
          updatedAt: now
        })
        .where(eq(properties.id, propertyId))
        .returning();

      if (!updated) return null;

      await recordAudit({
        actorId: adminUid,
        actorName: 'CampusStay Compliance Admin',
        action: approved ? 'APPROVE_PROPERTY_LISTING' : 'REJECT_PROPERTY_LISTING',
        entityType: 'Property',
        entityId: propertyId,
        details: `Listing '${updated.title}' was ${approved ? 'APPROVED' : 'REJECTED'}.${
          notes ? ` Notes: ${notes}` : ''
        }`
      });

      return mapRowToProperty(updated);
    } catch (error) {
      throw new Error('Database update failed while verifying property listing', { cause: error });
    }
  },

  async deleteProperty(actorUid: string, propertyId: string): Promise<boolean> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (rows.length === 0) return false;

      const current = rows[0];
      const actor = await getUserByUid(actorUid);
      if (actor?.role !== 'admin' && current.landlordUid !== actorUid) {
        throw new Error('Unauthorized');
      }

      await db.delete(savedProperties).where(eq(savedProperties.propertyId, propertyId));
      await db.delete(reviews).where(eq(reviews.propertyId, propertyId));
      await db.delete(inquiries).where(eq(inquiries.propertyId, propertyId));
      await db.delete(properties).where(eq(properties.id, propertyId));

      await recordAudit({
        actorId: actorUid,
        actorName: actor?.fullName || 'Landlord',
        action: 'DELETE_PROPERTY',
        entityType: 'Property',
        entityId: propertyId,
        details: `Deleted listing '${current.title}'.`
      });

      return true;
    } catch (error) {
      if (error instanceof Error && error.message === 'Unauthorized') throw error;
      throw new Error('Database delete failed while removing listing', { cause: error });
    }
  },

  // ── Saved Homes ──────────────────────────────────────────────────────────
  async toggleSaveProperty(studentUid: string, propertyId: string): Promise<boolean> {
    try {
      await ensureSeeded();
      const existing = await db
        .select()
        .from(savedProperties)
        .where(and(eq(savedProperties.userUid, studentUid), eq(savedProperties.propertyId, propertyId)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(savedProperties).where(eq(savedProperties.id, existing[0].id));
        return false;
      }

      await db.insert(savedProperties).values({ userUid: studentUid, propertyId });
      return true;
    } catch (error) {
      throw new Error('Database toggle failed for saved property', { cause: error });
    }
  },

  async unsaveProperty(studentUid: string, propertyId: string): Promise<boolean> {
    try {
      await ensureSeeded();
      await db
        .delete(savedProperties)
        .where(and(eq(savedProperties.userUid, studentUid), eq(savedProperties.propertyId, propertyId)));
      return true;
    } catch (error) {
      throw new Error('Database delete failed for saved property', { cause: error });
    }
  },

  async getSavedProperties(studentUid: string): Promise<Property[]> {
    try {
      await ensureSeeded();
      const savedRows = await db
        .select()
        .from(savedProperties)
        .where(eq(savedProperties.userUid, studentUid));

      if (savedRows.length === 0) return [];
      const savedIds = new Set(savedRows.map((s) => s.propertyId));
      const allProps = await db.select().from(properties);
      return allProps.filter((p) => savedIds.has(p.id)).map(mapRowToProperty);
    } catch (error) {
      throw new Error('Database query failed while loading saved stays', { cause: error });
    }
  },

  // ── Inquiries ────────────────────────────────────────────────────────────
  async createInquiry(
    student: User,
    propertyId: string,
    data: {
      message: string;
      moveInDate?: string;
      studentName?: string;
      studentEmail?: string;
      studentPhone?: string;
    }
  ): Promise<AccommodationBooking> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (rows.length === 0) throw new Error('Property not found');

      const prop = rows[0];
      const id = `inq-${Date.now()}`;
      const effectiveName = (data.studentName || '').trim() || student.fullName;
      const effectiveEmail = (data.studentEmail || '').trim() || student.email;
      const effectivePhone = (data.studentPhone || '').trim() || student.phoneNumber || 'Not provided';

      const [inserted] = await db
        .insert(inquiries)
        .values({
          id,
          propertyId: prop.id,
          propertyTitle: prop.title,
          studentUid: student.id,
          studentName: effectiveName,
          studentEmail: effectiveEmail,
          studentPhone: effectivePhone,
          landlordUid: prop.landlordUid,
          status: 'pending',
          moveInDate: data.moveInDate || new Date().toISOString().split('T')[0],
          monthlyRent: prop.pricePerMonth,
          depositAmount: prop.deposit,
          message: data.message
        })
        .returning();

      await db
        .update(properties)
        .set({ inquiriesCount: sql`${properties.inquiriesCount} + 1` })
        .where(eq(properties.id, prop.id));

      await recordAudit({
        actorId: student.id,
        actorName: effectiveName,
        action: 'SUBMIT_INQUIRY',
        entityType: 'AccommodationBooking',
        entityId: id,
        details: `${effectiveName} (${effectiveEmail}) inquired on '${prop.title}' to landlord ${prop.landlordName}.`
      });

      return mapRowToInquiry(inserted);
    } catch (error) {
      if (error instanceof Error && error.message === 'Property not found') throw error;
      throw new Error('Database write failed while creating student inquiry', { cause: error });
    }
  },

  async respondToInquiry(
    actorUid: string,
    inquiryId: string,
    status: 'accepted' | 'rejected',
    responseText?: string
  ): Promise<AccommodationBooking | null> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(inquiries).where(eq(inquiries.id, inquiryId)).limit(1);
      if (rows.length === 0) return null;

      const current = rows[0];
      if (current.landlordUid !== actorUid) {
        const actor = await getUserByUid(actorUid);
        if (actor?.role !== 'admin') {
          throw new Error('Unauthorized to respond to this inquiry');
        }
      }

      const [updated] = await db
        .update(inquiries)
        .set({
          status,
          landlordResponse: responseText || `Inquiry ${status} by landlord.`,
          respondedAt: new Date()
        })
        .where(eq(inquiries.id, inquiryId))
        .returning();

      await recordAudit({
        actorId: actorUid,
        actorName: 'Landlord',
        action: `INQUIRY_${status.toUpperCase()}`,
        entityType: 'AccommodationBooking',
        entityId: inquiryId,
        details: `Marked inquiry as ${status}.`
      });

      return mapRowToInquiry(updated);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Unauthorized')) throw error;
      throw new Error('Database update failed while responding to inquiry', { cause: error });
    }
  },

  async getStudentInquiries(studentUid: string): Promise<AccommodationBooking[]> {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.studentUid, studentUid))
        .orderBy(desc(inquiries.createdAt));
      return rows.map(mapRowToInquiry);
    } catch (error) {
      throw new Error('Database query failed while loading student inquiries', { cause: error });
    }
  },

  async getLandlordInquiries(landlordUid: string): Promise<AccommodationBooking[]> {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.landlordUid, landlordUid))
        .orderBy(desc(inquiries.createdAt));
      return rows.map(mapRowToInquiry);
    } catch (error) {
      throw new Error('Database query failed while loading landlord inquiries', { cause: error });
    }
  },

  async getAllInquiries(): Promise<AccommodationBooking[]> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
      return rows.map(mapRowToInquiry);
    } catch (error) {
      throw new Error('Database query failed while loading inquiries', { cause: error });
    }
  },

  // ── Reviews ──────────────────────────────────────────────────────────────
  async addReview(
    student: User,
    propertyId: string,
    data: {
      rating: number;
      comment: string;
      reviewerName?: string;
      cleanliness?: number;
      security?: number;
      landlord?: number;
    }
  ): Promise<PropertyReview> {
    try {
      await ensureSeeded();
      const propRows = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
      if (propRows.length === 0) throw new Error('Property not found');

      const reviewId = `rev-${Date.now()}`;
      const clampStar = (val: unknown): number | null => {
        if (val === undefined || val === null) return null;
        const n = Number(val);
        if (!Number.isFinite(n)) return null;
        return Math.max(1, Math.min(5, Math.round(n)));
      };
      const clampedRating = clampStar(data.rating) ?? 5;
      const effectiveReviewer = (data.reviewerName || '').trim().slice(0, 120) || student.fullName;

      const existingInquiries = await db
        .select({ id: inquiries.id })
        .from(inquiries)
        .where(
          and(
            eq(inquiries.propertyId, propertyId),
            eq(inquiries.studentUid, student.id)
          )
        )
        .limit(1);
      const hasVerifiedInquiry = existingInquiries.length > 0;

      const [inserted] = await db
        .insert(reviews)
        .values({
          id: reviewId,
          propertyId,
          studentUid: student.id,
          studentName: effectiveReviewer,
          studentAvatar: student.avatarUrl ?? null,
          rating: clampedRating,
          cleanlinessRating: clampStar(data.cleanliness),
          securityRating: clampStar(data.security),
          landlordRating: clampStar(data.landlord),
          comment: data.comment.slice(0, 2000),
          verifiedStay: hasVerifiedInquiry
        })
        .returning();

      const allPropReviews = await db
        .select()
        .from(reviews)
        .where(eq(reviews.propertyId, propertyId));
      const avg =
        allPropReviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, allPropReviews.length);

      await db
        .update(properties)
        .set({
          ratingAverage: Number(avg.toFixed(2)),
          reviewsCount: allPropReviews.length
        })
        .where(eq(properties.id, propertyId));

      await recordAudit({
        actorId: student.id,
        actorName: student.fullName,
        action: 'ADD_PROPERTY_REVIEW',
        entityType: 'PropertyReview',
        entityId: reviewId,
        details: `Reviewed '${propRows[0].title}' with ${clampedRating} stars.`
      });

      return mapRowToReview(inserted);
    } catch (error) {
      if (error instanceof Error && error.message === 'Property not found') throw error;
      throw new Error('Database insert failed while publishing review', { cause: error });
    }
  },

  // ── Reports & Moderation ─────────────────────────────────────────────────
  async createReport(
    reporter: User,
    data: { targetType: 'property' | 'landlord'; targetId: string; reason: string; description: string }
  ): Promise<Report> {
    try {
      await ensureSeeded();
      let targetTitle = 'Reported Item';
      if (data.targetType === 'property') {
        const p = await db.select().from(properties).where(eq(properties.id, data.targetId)).limit(1);
        if (p[0]) targetTitle = p[0].title;
      } else {
        const u = await getUserByUid(data.targetId);
        if (u) targetTitle = u.fullName;
      }

      const id = `rep-${Date.now()}`;
      const [inserted] = await db
        .insert(reports)
        .values({
          id,
          reporterUid: reporter.id,
          reporterName: reporter.fullName,
          targetType: data.targetType,
          targetId: data.targetId,
          targetTitle,
          reason: data.reason,
          description: data.description,
          status: 'pending'
        })
        .returning();

      await recordAudit({
        actorId: reporter.id,
        actorName: reporter.fullName,
        action: 'SUBMIT_COMPLAINT_REPORT',
        entityType: 'Report',
        entityId: id,
        details: `Filed report regarding ${data.targetType} '${targetTitle}' for ${data.reason}.`
      });

      return mapRowToReport(inserted);
    } catch (error) {
      throw new Error('Database write failed while creating report', { cause: error });
    }
  },

  async getReports(): Promise<Report[]> {
    try {
      await ensureSeeded();
      const rows = await db.select().from(reports).orderBy(desc(reports.createdAt));
      return rows.map(mapRowToReport);
    } catch (error) {
      throw new Error('Database query failed while loading reports', { cause: error });
    }
  },

  async actionReport(
    adminUid: string,
    reportId: string,
    status: 'actioned' | 'dismissed',
    notes: string
  ): Promise<Report | null> {
    try {
      await ensureSeeded();
      const [updated] = await db
        .update(reports)
        .set({
          status,
          moderatorNotes: notes,
          reviewedAt: new Date()
        })
        .where(eq(reports.id, reportId))
        .returning();

      if (!updated) return null;

      await recordAudit({
        actorId: adminUid,
        actorName: 'CampusStay Moderator',
        action: `REPORT_${status.toUpperCase()}`,
        entityType: 'Report',
        entityId: reportId,
        details: `Report for '${updated.targetTitle}' was ${status}. Notes: ${notes}`
      });

      return mapRowToReport(updated);
    } catch (error) {
      throw new Error('Database update failed while actioning report', { cause: error });
    }
  },

  // ── Admin Stats, Audit & Search ──────────────────────────────────────────
  async getAdminStats() {
    await ensureSeeded();
    const [allProps, allUsers, allInqs, allReps] = await Promise.all([
      this.getProperties({ includeUnverified: true }),
      getAllUsers(),
      this.getAllInquiries(),
      this.getReports()
    ]);

    return {
      totalProperties: allProps.length,
      verifiedProperties: allProps.filter((p) => p.isVerified).length,
      pendingProperties: allProps.filter((p) => !p.isVerified).length,
      activeVacancies: allProps.filter((p) => p.isVerified && p.isAvailable).length,
      totalUsers: allUsers.length,
      studentsCount: allUsers.filter((u) => u.role === 'student').length,
      landlordsCount: allUsers.filter((u) => u.role === 'landlord').length,
      verifiedLandlords: allUsers.filter((u) => u.role === 'landlord' && u.isVerified).length,
      pendingKycLandlords: allUsers.filter((u) => u.role === 'landlord' && u.kycStatus === 'pending').length,
      totalInquiries: allInqs.length,
      pendingReports: allReps.filter((r) => r.status === 'pending').length
    };
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    try {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.timestamp))
        .limit(100);
      return rows.map(mapRowToAuditLog);
    } catch (error) {
      throw new Error('Database query failed while loading audit logs', { cause: error });
    }
  },

  async searchGlobal(rawQuery: string, entity: string = 'all') {
    await ensureSeeded();
    const started = Date.now();
    const q = rawQuery.trim().toLowerCase();
    const items: Array<{
      entity: 'accommodation' | 'university';
      id: string;
      title: string;
      subtitle: string;
      imageUrl?: string;
      meta?: Record<string, unknown>;
    }> = [];

    if (!q) return { took: 0, count: 0, items: [] };

    if (entity === 'all' || entity === 'accommodation') {
      const matchedProps = await this.getProperties({ availableOnly: true, searchQuery: q });
      for (const p of matchedProps) {
        const primaryImg = p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url;
        items.push({
          entity: 'accommodation',
          id: p.id,
          title: p.title,
          subtitle: `${p.city}${p.neighborhood ? `, ${p.neighborhood}` : ''} · KES ${Number(p.pricePerMonth).toLocaleString()}/mo`,
          imageUrl: primaryImg,
          meta: {
            propertyType: p.propertyType,
            pricePerMonth: p.pricePerMonth,
            isVerified: p.isVerified,
            nearestUniversityName: p.nearestUniversityName
          }
        });
      }
    }

    if (entity === 'all' || entity === 'universities') {
      const allUnis = await this.getUniversities();
      const matchedUnis = allUnis.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.shortName.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q) ||
          u.county.toLowerCase().includes(q)
      );
      for (const u of matchedUnis) {
        items.push({
          entity: 'university',
          id: u.id,
          title: u.name,
          subtitle: `${u.city}, ${u.county} · ${u.campuses.length} campus hub(s)`,
          imageUrl: u.imageUrl,
          meta: { shortName: u.shortName, slug: u.slug }
        });
      }
    }

    return {
      took: Math.max(1, Date.now() - started),
      count: items.length,
      items
    };
  }
};
