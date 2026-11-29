# CampusConnect Backend v2 — API Contract & Environment Reference

> Extracted from `CampusConnect-Android/backend-v2` (`accommodation.controller.ts`, `search.controller.ts`, `reports.controller.ts`, `admin.controller.ts`, and `.env.example`).

---

## 1. Accommodation Endpoints (`/api/v1/accommodation` & `/api/v1/properties`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/accommodation/properties` (also `/api/v1/properties`) | Public / Student | List properties with filters: `city`, `type`/`propertyType`, `minPrice`, `maxPrice`, `universityId`, `campusId`, `amenities`, `availableOnly`, `verifiedOnly`, `searchQuery`, `sortBy` |
| `GET` | `/api/v1/accommodation/properties/:id` | Public / Student | Get full property detail, images, amenities, and verified stay reviews |
| `GET` | `/api/v1/accommodation/properties/:id/reviews` | Public | Paginated reviews for a property |
| `POST` | `/api/v1/accommodation/properties` | Landlord / Admin | Create a new accommodation listing |
| `PATCH` | `/api/v1/accommodation/properties/:id` | Landlord / Admin | Update property details or pricing |
| `DELETE` | `/api/v1/accommodation/properties/:id` | Landlord / Admin | Delete own property listing |
| `POST` | `/api/v1/accommodation/properties/:id/inquire` | Student | Submit booking inquiry (`message`, `moveInDate`) |
| `POST` | `/api/v1/accommodation/properties/:id/save` | Student | Save property to favourites (toggle/save) |
| `DELETE` | `/api/v1/accommodation/properties/:id/save` | Student | Remove property from favourites |
| `GET` | `/api/v1/accommodation/saved` | Student | Get saved / favourite properties |
| `POST` | `/api/v1/accommodation/properties/:id/reviews` | Student | Submit a review (`rating`, `comment`, sub-ratings) |
| `POST` | `/api/v1/properties/:id/report` | Authenticated | Report a listing for fraud or inaccurate pricing |

---

## 2. Global Search Endpoints (`/api/v1/search`)

| Method | Endpoint | Query Params | Description |
|---|---|---|---|
| `GET` | `/api/v1/search` | `q` (min 2 chars), `entity` (`all` \| `accommodation` \| `universities`), `page`, `limit` | Normalized `{ entity, id, title, subtitle, imageUrl, meta }` results + `took` (ms) |

---

## 3. Moderation Reports Endpoints (`/api/v1/reports`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/reports` | Authenticated | Submit report (`targetType`, `targetId`, `reason`, `description`) — guards duplicate pending reports with `409 Conflict` |
| `GET` | `/api/v1/reports/pending` | Admin | List pending moderation reports |
| `PATCH` | `/api/v1/reports/:id/review` | Admin | Review report (`status`: `actioned` \| `dismissed`, `moderatorNote`) |

---

## 4. Environment Variables Template (`.env.example` from `backend-v2`)

```dotenv
# App
NODE_ENV=development
PORT=3000
APP_NAME=CampusConnect
APP_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:3000,http://localhost:8080

# PostgreSQL
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=campusconnect
DATABASE_PASSWORD=campusconnect_dev
DATABASE_NAME=campusconnect
DATABASE_URL=
DATABASE_SSL=false
TYPEORM_RUN_MIGRATIONS=false

# JWT
JWT_ACCESS_SECRET=CHANGE_THIS_TO_A_SECURE_64_CHAR_STRING
JWT_REFRESH_SECRET=CHANGE_THIS_TO_A_DIFFERENT_64_CHAR_STRING
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis (BullMQ queues + caching)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
REDIS_URL=

# MFA (Round 2)
MFA_ENCRYPTION_KEY=

# SMTP Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=CampusConnect <noreply@campusconnect.app>

# File Storage (Round 3)
STORAGE_PROVIDER=local
AWS_S3_BUCKET=
AWS_S3_REGION=auto
AWS_S3_ENDPOINT=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_CDN_URL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
UPLOAD_DEST=./uploads
MAX_FILE_SIZE_MB=10

# Logging
LOG_LEVEL=debug
LOG_DIR=./logs
```
