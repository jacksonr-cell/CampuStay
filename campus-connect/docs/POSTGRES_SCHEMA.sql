-- ============================================================================
-- CampusConnect Backend v2 — PostgreSQL 16 Schema (Accommodation & Security)
-- Extracted from:
--   - docker/postgres/init.sql
--   - src/database/migrations/1700000000000-InitialSchema.ts
--   - src/database/migrations/1700000100000-SecurityTables.ts
--   - src/database/migrations/1700000200000-ReportsTable.ts
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── Core Enums ───────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "user_role_enum" AS ENUM ('student', 'club_leader', 'landlord', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "property_type_enum" AS ENUM ('hostel', 'apartment', 'studio', 'shared_room', 'private_room', 'bedsitter');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "amenity_category_enum" AS ENUM ('utilities', 'security', 'connectivity', 'appliances', 'transport', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "booking_status_enum" AS ENUM ('inquiry', 'pending', 'accepted', 'rejected', 'cancelled', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "login_status_enum" AS ENUM ('success', 'failed_password', 'failed_not_found', 'failed_inactive', 'failed_mfa');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "report_reason_enum" AS ENUM (
    'spam', 'harassment', 'hate_speech', 'misinformation', 'inappropriate',
    'scam', 'intellectual_property', 'inaccurate_pricing', 'misleading_photos',
    'already_occupied', 'unresponsive_landlord', 'safety_concern', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "report_status_enum" AS ENUM ('pending', 'reviewed', 'actioned', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "report_target_type_enum" AS ENUM ('post', 'comment', 'user', 'listing', 'property', 'event', 'message', 'landlord');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Users & Refresh Tokens ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "users" (
  "id"                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "email"              VARCHAR(255) NOT NULL UNIQUE,
  "username"           VARCHAR(50) NOT NULL UNIQUE,
  "password_hash"      VARCHAR(255) NOT NULL,
  "first_name"         VARCHAR(100) NOT NULL,
  "last_name"          VARCHAR(100) NOT NULL,
  "avatar_url"         TEXT,
  "cover_image_url"    TEXT,
  "bio"                TEXT,
  "university"         VARCHAR(200),
  "student_id"         VARCHAR(50),
  "course_of_study"    VARCHAR(200),
  "year_of_study"      INTEGER,
  "role"               "user_role_enum" NOT NULL DEFAULT 'student',
  "is_verified"        BOOLEAN NOT NULL DEFAULT false,
  "is_email_verified"  BOOLEAN NOT NULL DEFAULT false,
  "is_active"          BOOLEAN NOT NULL DEFAULT true,
  "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false,
  "reputation_points"  INTEGER NOT NULL DEFAULT 0,
  "followers_count"    INTEGER NOT NULL DEFAULT 0,
  "following_count"    INTEGER NOT NULL DEFAULT 0,
  "posts_count"        INTEGER NOT NULL DEFAULT 0,
  "last_seen_at"       TIMESTAMP,
  "google_id"          VARCHAR(255) UNIQUE,
  "created_at"         TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"         TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_users_email"      ON "users" ("email");
CREATE INDEX IF NOT EXISTS "idx_users_username"   ON "users" ("username");
CREATE INDEX IF NOT EXISTS "idx_users_university" ON "users" ("university");
CREATE INDEX IF NOT EXISTS "idx_users_role"       ON "users" ("role");

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
  "id"         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"    UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" VARCHAR(255) NOT NULL,
  "expires_at" TIMESTAMP NOT NULL,
  "ip_address" VARCHAR(45),
  "user_agent" TEXT,
  "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_refresh_tokens_user" ON "refresh_tokens" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_refresh_tokens_exp"  ON "refresh_tokens" ("expires_at");

-- ── Accommodation (Kabarak Nest / CampusStay) ────────────────────────────────

CREATE TABLE IF NOT EXISTS "properties" (
  "id"              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "landlord_id"     UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title"           VARCHAR(255) NOT NULL,
  "description"     TEXT NOT NULL,
  "property_type"   "property_type_enum" NOT NULL,
  "address"         VARCHAR(500) NOT NULL,
  "city"            VARCHAR(100) NOT NULL,
  "neighborhood"    VARCHAR(100),
  "county"          VARCHAR(100),
  "latitude"        DECIMAL(10,8),
  "longitude"       DECIMAL(11,8),
  "price_per_month" DECIMAL(10,2) NOT NULL,
  "currency"        VARCHAR(10) NOT NULL DEFAULT 'KES',
  "deposit"         DECIMAL(10,2),
  "available_from"  DATE,
  "available_to"    DATE,
  "is_available"    BOOLEAN NOT NULL DEFAULT true,
  "is_verified"     BOOLEAN NOT NULL DEFAULT false,
  "is_featured"     BOOLEAN NOT NULL DEFAULT false,
  "bedrooms"        INTEGER NOT NULL DEFAULT 1,
  "bathrooms"       INTEGER NOT NULL DEFAULT 1,
  "max_occupants"   INTEGER NOT NULL DEFAULT 1,
  "rating_average"  DECIMAL(3,2) NOT NULL DEFAULT 0,
  "reviews_count"   INTEGER NOT NULL DEFAULT 0,
  "views_count"     INTEGER NOT NULL DEFAULT 0,
  "inquiries_count" INTEGER NOT NULL DEFAULT 0,
  "created_at"      TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_props_landlord"  ON "properties" ("landlord_id");
CREATE INDEX IF NOT EXISTS "idx_props_city"      ON "properties" ("city");
CREATE INDEX IF NOT EXISTS "idx_props_available" ON "properties" ("is_available");
CREATE INDEX IF NOT EXISTS "idx_props_type"      ON "properties" ("property_type");
CREATE INDEX IF NOT EXISTS "idx_props_price"     ON "properties" ("price_per_month");
CREATE INDEX IF NOT EXISTS "idx_props_location"  ON "properties" USING GIST (
  point(longitude::float8, latitude::float8) gist_point_ops
) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE TABLE IF NOT EXISTS "property_images" (
  "id"          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "property_id" UUID NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "image_url"   TEXT NOT NULL,
  "is_primary"  BOOLEAN NOT NULL DEFAULT false,
  "sort_order"  INTEGER NOT NULL DEFAULT 0,
  "caption"     VARCHAR(255),
  "created_at"  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "property_amenities" (
  "id"           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "property_id"  UUID NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "amenity_name" VARCHAR(100) NOT NULL,
  "category"     "amenity_category_enum" NOT NULL DEFAULT 'other'
);

CREATE TABLE IF NOT EXISTS "property_reviews" (
  "id"                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "property_id"        UUID NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "reviewer_id"        UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "rating"             INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  "content"            TEXT,
  "rating_cleanliness" INTEGER CHECK (rating_cleanliness BETWEEN 1 AND 5),
  "rating_value"       INTEGER CHECK (rating_value BETWEEN 1 AND 5),
  "rating_location"    INTEGER CHECK (rating_location BETWEEN 1 AND 5),
  "rating_landlord"    INTEGER CHECK (rating_landlord BETWEEN 1 AND 5),
  "created_at"         TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"         TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("property_id", "reviewer_id")
);

CREATE TABLE IF NOT EXISTS "accommodation_bookings" (
  "id"                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "property_id"       UUID NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "student_id"        UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status"            "booking_status_enum" NOT NULL DEFAULT 'inquiry',
  "move_in_date"      DATE,
  "move_out_date"     DATE,
  "message"           TEXT,
  "landlord_response" TEXT,
  "responded_at"      TIMESTAMP,
  "created_at"        TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"        TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_bookings_property" ON "accommodation_bookings" ("property_id");
CREATE INDEX IF NOT EXISTS "idx_bookings_student"  ON "accommodation_bookings" ("student_id");

CREATE TABLE IF NOT EXISTS "saved_listings" (
  "id"          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"     UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "property_id" UUID NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "saved_at"    TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("user_id", "property_id")
);

-- ── Round 2 Security & Session Hardening Tables ──────────────────────────────

CREATE TABLE IF NOT EXISTS "email_verification_tokens" (
  "id"         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"    UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" VARCHAR(255) NOT NULL UNIQUE,
  "expires_at" TIMESTAMP NOT NULL,
  "used_at"    TIMESTAMP,
  "created_at" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_email_tokens_user" ON "email_verification_tokens" ("user_id");

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
  "id"           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"      UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash"   VARCHAR(255) NOT NULL UNIQUE,
  "expires_at"   TIMESTAMP NOT NULL,
  "used_at"      TIMESTAMP,
  "requested_ip" VARCHAR(45),
  "created_at"   TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_reset_tokens_user" ON "password_reset_tokens" ("user_id");

CREATE TABLE IF NOT EXISTS "login_history" (
  "id"                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"           UUID REFERENCES "users"("id") ON DELETE CASCADE,
  "email_attempted"   VARCHAR(255),
  "status"            "login_status_enum" NOT NULL,
  "ip_address"        VARCHAR(45),
  "user_agent"        TEXT,
  "device"            VARCHAR(100),
  "browser"           VARCHAR(100),
  "os"                VARCHAR(100),
  "city"              VARCHAR(100),
  "country"           VARCHAR(100),
  "is_suspicious"     BOOLEAN NOT NULL DEFAULT false,
  "suspicious_reason" VARCHAR(255),
  "created_at"        TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_login_history_user"    ON "login_history" ("user_id");
CREATE INDEX IF NOT EXISTS "idx_login_history_created" ON "login_history" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_login_history_email"   ON "login_history" ("email_attempted");

CREATE TABLE IF NOT EXISTS "user_sessions" (
  "id"               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "user_id"          UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "refresh_token_id" UUID,
  "device_name"      VARCHAR(150),
  "browser"          VARCHAR(100),
  "os"               VARCHAR(100),
  "ip_address"       VARCHAR(45),
  "city"             VARCHAR(100),
  "country"          VARCHAR(100),
  "is_current"       BOOLEAN NOT NULL DEFAULT false,
  "last_active_at"   TIMESTAMP NOT NULL DEFAULT NOW(),
  "revoked_at"       TIMESTAMP,
  "created_at"       TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"       TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_sessions_user" ON "user_sessions" ("user_id");

CREATE TABLE IF NOT EXISTS "mfa_secrets" (
  "user_id"      UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "secret"       VARCHAR(255) NOT NULL,
  "is_enabled"   BOOLEAN NOT NULL DEFAULT false,
  "backup_codes" JSONB NOT NULL DEFAULT '[]',
  "verified_at"  TIMESTAMP,
  "created_at"   TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ── Round 3 Content Moderation Reports Table ─────────────────────────────────

CREATE TABLE IF NOT EXISTS "reports" (
  "id"             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "reporter_id"    UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "target_type"    "report_target_type_enum" NOT NULL,
  "target_id"      UUID NOT NULL,
  "reason"         "report_reason_enum" NOT NULL,
  "description"    TEXT,
  "status"         "report_status_enum" NOT NULL DEFAULT 'pending',
  "reviewed_by"    UUID REFERENCES "users"("id") ON DELETE SET NULL,
  "moderator_note" TEXT,
  "reviewed_at"    TIMESTAMP,
  "created_at"     TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at"     TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "idx_reports_status"   ON "reports" ("status");
CREATE INDEX IF NOT EXISTS "idx_reports_target"   ON "reports" ("target_type", "target_id");
CREATE INDEX IF NOT EXISTS "idx_reports_reporter" ON "reports" ("reporter_id");
