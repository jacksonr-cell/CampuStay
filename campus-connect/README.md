# Campus Connect: Independent Student Accommodation Web Platform

**Campus Connect** is an independent, commercial-grade student accommodation discovery, landlord management, and campus housing verification platform designed for tertiary students across Kenya (and expandable internationally).

Originally extracted from the *Kabarak Nest* accommodation subsystem within the CampusConnect archive, this project now operates completely independently of any other platform, featuring its own dedicated frontend, backend, PostgreSQL database, authentication, and deployment pipeline.

---

## Key Capabilities

### 1. Student Accommodation Discovery
- **University & Campus Geolocation**: Search across major Kenyan institutions (Strathmore University, University of Nairobi, JKUAT Juja, Kenyatta University, Kabarak University, and more).
- **Interactive Proximity Map**: Visual campus gate geofencing, walking radius circles (500m / 1.2km), and one-click Google Maps directions.
- **Transparent Rental Terms**: Direct prices in Kenya Shillings (KES), deposit requirements, and zero broker commissions.
- **Vacancy Freshness Engine**: Confirmed 30-day availability stamps preventing stale "ghost" listings.
- **Student Resident Reviews**: Verified stay reviews rating cleanliness, security, and landlord responsiveness.
- **Direct Landlord Inquiries**: One-click booking request submission with preferred move-in dates.
- **Fraud Prevention**: Student reporting desk for flagging inaccurate rates, stolen photos, or suspicious deposit demands.

### 2. Landlord Hub
- **Listing Management**: Register and manage bedsitters, studios, 1-bedroom apartments, and shared hostel wings.
- **30-Day Freshness Confirmation**: Landlords can re-verify room availability with a single tap to boost listing visibility.
- **Direct Student Inquiries**: Inbox for reviewing student profiles, proposed move-in dates, and confirming viewing appointments.
- **KYC & Title Verification**: Upload National ID and ownership deeds to earn the platform "Verified Landlord" trust badge.

### 3. Trust, Safety & Compliance (KDPA 2019)
- **ODPC Framework Compliance**: Explicit data minimisation and consent mechanisms under the Kenya Data Protection Act, 2019.
- **Data Subject Rights**: Built-in self-service tools for instant data export (`/api/v1/auth/compliance/export/:id`) and statutory Right to Erasure (`/api/v1/auth/compliance/delete/:id`).
- **Administrative Moderation Desk**: Review landlord KYC proofs, triage student fraud complaints, and inspect system audit logs.

---

## Technical Architecture

```
Campus Connect Web (React 19 + TypeScript + Tailwind CSS 4)
                  │
                  ▼
REST API Backend (Express 4 / Node.js — aligned with backend-v2 NestJS contracts)
   ├── /api/v1/accommodation & /api/v1/properties  (Search, PDP, Reviews, Save, Inquire)
   ├── /api/v1/search       (Global pg_trgm-compatible search across listings & campuses)
   ├── /api/v1/reports      (Content/Listing fraud reporting & moderation review)
   ├── /api/v1/inquiries    (Student Booking Requests & Landlord Responses)
   ├── /api/v1/landlord     (Listing CRUD, 30-Day Vacancy Confirmations, KYC)
   ├── /api/v1/admin        (KYC Vetting, Complaints Triage, Audit Logs)
   ├── /api/v1/auth         (Sessions, Roles, KDPA 2019 Data Rights)
   └── /api/v1/geo          (Universities & Campus Geofencing)
                  │
                  ▼
Relational Database (PostgreSQL 16 / Cloud SQL — see docs/POSTGRES_SCHEMA.sql)
```

## Extracted Project & Backend Documents

- [`docs/BACKEND_ARCHITECTURE.md`](./docs/BACKEND_ARCHITECTURE.md) — Backend v2 architecture (Accommodation, Search, Reports, Security/MFA, Admin).
- [`docs/POSTGRES_SCHEMA.sql`](./docs/POSTGRES_SCHEMA.sql) — Complete PostgreSQL 16 DDL (`users`, `properties`, `property_images`, `property_amenities`, `property_reviews`, `accommodation_bookings`, `saved_listings`, `reports`, security tables).
- [`docs/API_SPEC_AND_ENV.md`](./docs/API_SPEC_AND_ENV.md) — Endpoint contracts and environment configuration template.
- [`docs/CAMPUSSTAY_DOCUMENTATION.md`](./docs/CAMPUSSTAY_DOCUMENTATION.md) — Kabarak University working report outline and verification checklist.

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start PostgreSQL container
docker compose up -d postgres

# 4. Start Development Server
npm run dev
```

Visit `http://localhost:3000` to access the application.

---

## Production Deployment (Google Cloud Run / Render)

```bash
# Build the production bundle
npm run build

# Start production server
npm run start
```
