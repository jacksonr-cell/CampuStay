# CampusConnect Backend v2 — Architecture & Integration Reference

> Extracted and consolidated from `CampusConnect-Android/backend-v2` (NestJS 10 + PostgreSQL 16 + TypeORM) as the authoritative backend specification for **Campus Connect (CampusStay)**.

---

## 1. Platform Overview

The `backend-v2` architecture is a production-grade modular backend designed for Kenyan university student services, with **Kabarak Nest (Student Accommodation)** integrated as a first-class core domain alongside authentication, global search, content moderation, file uploads, and administrative analytics.

### Tech Stack
| Layer | Reference Stack (`backend-v2`) | Active Local Bridge (Express 4) |
|---|---|---|
| Framework | NestJS 10 (TypeScript strict) | Express 4 + `tsx` (`server.ts`) |
| Database | PostgreSQL 16 + TypeORM | Relational store (`src/campus-connect/server/db.ts`) + PostgreSQL DDL |
| Extensions | `uuid-ossp`, `pg_trgm`, GiST spatial | Trigram-style multi-field search & Haversine geofencing |
| Authentication | JWT access + refresh rotation, TOTP MFA | `/api/v1/auth/*` session & role endpoints + KDPA 2019 |
| Cache / Queues | Redis 7 + BullMQ (email, notifications) | Direct synchronous execution in dev |
| File Uploads | Provider-agnostic (`local` / `s3` / `cloudinary`) + `sharp` | Bundled property photos in `public/assets/images/`, served at `/assets/images/` |
| Real-time | Socket.io WebSocket Gateway (`/ws`) | Instant REST polling / state refresh |

---

## 2. Core Modules Extracted for Accommodation

### A. Accommodation Module (`src/modules/accommodation/`)
- **Entities**:
  - `Property`: Core listing owned by `landlord_id` (`users`), supporting `property_type` (`hostel`, `apartment`, `studio`, `shared_room`, `private_room`, `bedsitter`), geospatial coordinates (`latitude`, `longitude` with GiST point index), monthly rent in `KES`, deposit, availability window, verification status, bedrooms/bathrooms/max occupants, average rating, views count, and inquiries count.
  - `PropertyImage`: Ordered photos (`sort_order`, `is_primary`, `caption`) with `full` (1200w), `card` (600w), and `thumb` (300w) variants.
  - `PropertyAmenity`: Structured amenities categorized under `utilities`, `security`, `connectivity`, `appliances`, `transport`, `other`.
  - `PropertyReview`: Verified student reviews (`UNIQUE (property_id, reviewer_id)`) capturing overall rating plus sub-scores (`rating_cleanliness`, `rating_value`, `rating_location`, `rating_landlord`).
  - `AccommodationBooking`: Student inquiries and booking requests with status lifecycle (`inquiry`, `pending`, `accepted`, `rejected`, `cancelled`, `completed`), `move_in_date`, `move_out_date`, student message, and `landlord_response`.
  - `SavedListing`: Student wishlist (`UNIQUE (user_id, property_id)`).
- **Business Rules**:
  - Landlords and Admins can create, update, and delete listings (`@Roles(UserRole.LANDLORD, UserRole.ADMIN)`).
  - Students can browse with filters (`city`, `type`, `minPrice`, `maxPrice`, plus local extensions `universityId`, `campusId`, `amenities`, `availableOnly`), save/unsave listings, submit inquiries, and leave verified stay reviews.

### B. Global Search Module (`src/modules/search/`)
- **Endpoint**: `GET /api/v1/search?q=<query>&entity=accommodation` (or `entity=all`).
- **Behavior**: Searches `properties` (`title`, `city`, `neighborhood`, `description`) using PostgreSQL `pg_trgm` / case-insensitive matching on available properties (`is_available = true`), returning normalized items:
  ```json
  {
    "entity": "accommodation",
    "id": "prop-...",
    "title": "...",
    "subtitle": "Nairobi, Madaraka · KES 14,500/mo",
    "imageUrl": "...",
    "meta": {
      "propertyType": "studio",
      "pricePerMonth": 14500,
      "isVerified": true
    }
  }
  ```
- Includes `took` latency in milliseconds and total `count`.

### C. Content Reporting & Moderation (`src/modules/reports/`)
- **Table**: `reports` (`reporter_id`, `target_type`, `target_id`, `reason`, `description`, `status`, `reviewed_by`, `moderator_note`, `reviewed_at`).
- **Reasons**: `spam`, `harassment`, `hate_speech`, `misinformation`, `inappropriate`, `scam`, `intellectual_property`, `other` (plus accommodation-specific reasons `inaccurate_pricing`, `misleading_photos`, `already_occupied`, `unresponsive_landlord`, `safety_concern`).
- **Conflict Guard**: Duplicate pending reports from the same user against the same target return `409 Conflict`.

### D. Round 2 — Security & Session Hardening
- **Tables**: `email_verification_tokens`, `password_reset_tokens` (SHA-256 hashed, 1h expiry, rate-limited 3/hr), `login_history` (suspicious IP / brute-force tracking after 5 failed attempts in 15 min), `user_sessions` (parsed device/browser/OS with remote revocation), and `mfa_secrets` (AES-encrypted TOTP secrets via `otplib` + QR + 10 bcrypt backup codes).

### E. Round 3 — Admin Dashboard & Audit Logging
- **Analytics**: Platform overview (`/api/v1/admin/stats` & `/dashboard`), active vacancies, verified landlords, pending KYC queue, pending reports queue, and immutable security audit logs.
- **User Governance**: Activate/deactivate accounts, role changes, verification badge grants, and soft-delete / KDPA 2019 Right to Erasure anonymization.
