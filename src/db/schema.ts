import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export interface CampusJson {
  id: string;
  universityId: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface PropertyImageJson {
  id: string;
  propertyId: string;
  url: string;
  caption?: string;
  isPrimary: boolean;
  displayOrder: number;
}

export interface PropertyAmenityJson {
  id: string;
  propertyId: string;
  name: string;
  category: 'Security' | 'Water' | 'Power' | 'Connectivity' | 'Furnishing' | 'Convenience';
  icon?: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  phoneNumber: text('phone_number'),
  role: text('role').notNull().default('student'),
  passwordHash: text('password_hash'),
  avatarUrl: text('avatar_url'),
  university: text('university'),
  studentId: text('student_id'),
  courseOfStudy: text('course_of_study'),
  isVerified: boolean('is_verified').notNull().default(false),
  kycStatus: text('kyc_status').notNull().default('unverified'),
  kycDocumentUrl: text('kyc_document_url'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const counties = pgTable('counties', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  region: text('region').notNull().default('Kenya')
});

export const universities = pgTable('universities', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  slug: text('slug').notNull().unique(),
  countyId: integer('county_id').references(() => counties.id),
  county: text('county').notNull(),
  city: text('city').notNull(),
  website: text('website').notNull(),
  imageUrl: text('image_url'),
  description: text('description'),
  establishedYear: integer('established_year'),
  studentPopulation: text('student_population'),
  campusesJson: jsonb('campuses_json').$type<CampusJson[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const accommodationAreas = pgTable('accommodation_areas', {
  id: serial('id').primaryKey(),
  universityId: text('university_id')
    .references(() => universities.id)
    .notNull(),
  name: text('name').notNull(),
  distanceMeters: integer('distance_meters').notNull(),
  walkingMinutes: integer('walking_minutes').notNull(),
  minRent: integer('min_rent').notNull(),
  maxRent: integer('max_rent').notNull(),
  popularTypesJson: jsonb('popular_types_json').$type<string[]>().notNull()
});

export const properties = pgTable('properties', {
  id: text('id').primaryKey(),
  landlordUid: text('landlord_uid').notNull(),
  landlordName: text('landlord_name').notNull(),
  landlordPhone: text('landlord_phone').notNull(),
  landlordEmail: text('landlord_email').notNull(),
  landlordVerified: boolean('landlord_verified').notNull().default(false),
  title: text('title').notNull(),
  description: text('description').notNull(),
  propertyType: text('property_type').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  neighborhood: text('neighborhood').notNull(),
  county: text('county').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  nearestUniversityId: text('nearest_university_id')
    .references(() => universities.id)
    .notNull(),
  nearestUniversityName: text('nearest_university_name').notNull(),
  nearestCampusId: text('nearest_campus_id').notNull(),
  nearestCampusName: text('nearest_campus_name').notNull(),
  distanceToCampusMeters: integer('distance_to_campus_meters').notNull(),
  walkingMinutes: integer('walking_minutes').notNull(),
  pricePerMonth: integer('price_per_month').notNull(),
  currency: text('currency').notNull().default('KES'),
  deposit: integer('deposit').notNull(),
  availableFrom: text('available_from'),
  isAvailable: boolean('is_available').notNull().default(true),
  isVerified: boolean('is_verified').notNull().default(false),
  isFeatured: boolean('is_featured').notNull().default(false),
  bedrooms: integer('bedrooms').notNull().default(1),
  bathrooms: integer('bathrooms').notNull().default(1),
  maxOccupants: integer('max_occupants').notNull().default(1),
  ratingAverage: doublePrecision('rating_average').notNull().default(5.0),
  reviewsCount: integer('reviews_count').notNull().default(0),
  viewsCount: integer('views_count').notNull().default(0),
  inquiriesCount: integer('inquiries_count').notNull().default(0),
  lastConfirmedAt: timestamp('last_confirmed_at').defaultNow().notNull(),
  imagesJson: jsonb('images_json').$type<PropertyImageJson[]>().notNull(),
  amenitiesJson: jsonb('amenities_json').$type<PropertyAmenityJson[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export const savedProperties = pgTable('saved_properties', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  propertyId: text('property_id')
    .references(() => properties.id)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const inquiries = pgTable('inquiries', {
  id: text('id').primaryKey(),
  propertyId: text('property_id')
    .references(() => properties.id)
    .notNull(),
  propertyTitle: text('property_title').notNull(),
  studentUid: text('student_uid').notNull(),
  studentName: text('student_name').notNull(),
  studentEmail: text('student_email').notNull(),
  studentPhone: text('student_phone'),
  landlordUid: text('landlord_uid').notNull(),
  status: text('status').notNull().default('pending'),
  moveInDate: text('move_in_date'),
  monthlyRent: integer('monthly_rent').notNull(),
  depositAmount: integer('deposit_amount'),
  message: text('message').notNull(),
  landlordResponse: text('landlord_response'),
  respondedAt: timestamp('responded_at'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const reviews = pgTable('reviews', {
  id: text('id').primaryKey(),
  propertyId: text('property_id')
    .references(() => properties.id)
    .notNull(),
  studentUid: text('student_uid').notNull(),
  studentName: text('student_name').notNull(),
  studentAvatar: text('student_avatar'),
  rating: integer('rating').notNull(),
  cleanlinessRating: integer('cleanliness_rating'),
  securityRating: integer('security_rating'),
  landlordRating: integer('landlord_rating'),
  comment: text('comment').notNull(),
  verifiedStay: boolean('verified_stay').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const reports = pgTable('reports', {
  id: text('id').primaryKey(),
  reporterUid: text('reporter_uid').notNull(),
  reporterName: text('reporter_name').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  targetTitle: text('target_title').notNull(),
  reason: text('reason').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('pending'),
  moderatorNotes: text('moderator_notes'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  details: text('details').notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull()
});

export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: text('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const universitiesRelations = relations(universities, ({ one, many }) => ({
  countyRecord: one(counties, {
    fields: [universities.countyId],
    references: [counties.id]
  }),
  areas: many(accommodationAreas),
  properties: many(properties)
}));

export const accommodationAreasRelations = relations(accommodationAreas, ({ one }) => ({
  university: one(universities, {
    fields: [accommodationAreas.universityId],
    references: [universities.id]
  })
}));
