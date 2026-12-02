# Security Summary

**Reviewed Files**: 26
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Account Linking & Email Trust | `src/middleware/auth.ts`, `src/db/users.ts` | 68, 29 | Sign-in tokens with an unverified email could match an existing account by email address. | High | Fixed | Required `email_verified === true` before accepting email claims or matching existing user accounts by email. |
| Cross-Origin Mutation Guard | `src/middleware/auth.ts`, `src/campus-connect/server/app.ts` | 59, 30 | Cookie-authenticated write requests checked `X-Requested-With` before checking `Origin`, and accepted unvalidated forwarded host headers for CORS. | Medium | Fixed | Enforced strict hostname validation on `Host` / `X-Forwarded-Host` and checked `Origin` / `Referer` first whenever present before allowing cookie-backed mutations. |
| AI Endpoint Prompt & Model Controls | `src/campus-connect/server/routes/aiRoutes.ts` | 48 | Client requests could override `systemInstruction`, supply arbitrary `modelName` values, send unbounded message payloads, and receive raw internal error messages. | Medium | Fixed | Locked the concierge system instruction server-side, restricted models to an allowlist, bounded message count/length, removed raw error text from fallback output, and added rate limiting. |
| Brute-Force & Spam Protection | `src/middleware/rateLimit.ts`, `src/campus-connect/server/routes/*.ts` | 1 | Login, registration, admin setup claim, contact, inquiry, and report endpoints had no per-IP request throttling. | Medium | Fixed | Added sliding-window IP rate limiting across authentication, concierge, contact, inquiry, review, and report routes. |
| Input Bounds & Update Validation | `src/campus-connect/server/routes/propertiesRouter.ts`, `src/db/repository.ts` | 64, 537 | Numeric query filters (`minPrice`, `maxPrice`, `maxDistanceMeters`) and landlord property updates lacked finite range validation, allowing negative prices or database errors. | Low | Fixed | Added bounded positive-integer parsing for filter params, clamped review sub-ratings to `1–5`, and validated property update fields with clean `400` responses. |
| Security Headers & Erasure Cleanup | `src/campus-connect/server/app.ts`, `src/campus-connect/server/routes/authRouter.ts`, `src/db/users.ts` | 17, 265, 414 | Express exposed `X-Powered-By`, lacked baseline defensive headers, did not clear the session cookie on self-erasure, and could hit foreign-key conflicts when erasing landlord accounts. | Low | Fixed | Disabled `x-powered-by`, added `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`, cleared cookies on self-erasure, and cascade-cleaned dependent listing rows during erasure. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `.env.example`, `src/campus-connect/server/utils/notifications.ts`, `src/campus-connect/server/routes/aiRoutes.ts` | Private credentials (`GEMINI_API_KEY`, `RESEND_API_KEY`, `ADMIN_PASSCODE`, SQL credentials) stay exclusively on the server via `process.env` and are redacted in error logs. |
| Password & Session Integrity | `src/campus-connect/server/utils/session.ts`, `src/middleware/auth.ts` | Passwords use `scrypt` with random 16-byte salts and timing-safe checks; sessions use HMAC-SHA256 signed tokens stored in `HttpOnly` cookies or React memory (never `localStorage`) and reject forged prefixes. |
| Database Queries | `src/db/repository.ts`, `src/db/users.ts` | All PostgreSQL reads and writes use Drizzle ORM parameterized builders with no raw string-concatenated SQL. |
| Role-Based Access & Ownership | `src/middleware/auth.ts`, `src/campus-connect/server/routes/adminRouter.ts`, `src/campus-connect/server/routes/landlordRouter.ts` | Admin and landlord operations enforce server-side session verification, role checks, ownership checks, and block landlords from self-approving unverified listings. |
| Link & Asset URL Safety | `src/campus-connect/utils/assetUrl.ts`, `src/campus-connect/components/AdminDashboard.tsx` | Dynamic external links and listing image/KYC URLs validate for safe `/images/` paths or `http(s):` schemes (`javascript:` / `data:` blocked) and open external tabs with `rel="noopener noreferrer"`. |

---

## PoC Verification

### Unverified Email Account-Linking Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Email Verification Check During Account Linking |
| Impact | High |
| Affected File | `src/middleware/auth.ts:68`, `src/db/users.ts:29` |
| Test Scenario | Calling `getOrCreateUser(uid, 'jacksonkipchumba001@gmail.com', 'Spoofed Caller', undefined, false)` with `emailVerified = false` |

#### How It Was Fixed
Both the Firebase token handler and `getOrCreateUser` now require `email_verified === true` before accepting an email claim or matching an existing user record by email.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller supplies an unverified email token or calls `getOrCreateUser(..., false)` | Enters `src/middleware/auth.ts:68` / `src/db/users.ts:29` |
| 2 | `middleware/auth.ts` rejects any token where `decoded.email && decoded.email_verified !== true`; `getOrCreateUser` skips `byEmail` lookup when `emailVerified` is false | Existing account lookup bypassed |
| 3 | Isolated non-privileged student record created under `uid@unverified.campusstay.invalid` (or token rejected at middleware with `401`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - An unverified email claim can no longer match or sign into an existing administrator or landlord account.

---

### Cross-Origin Mutation & CORS Host Validation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Request Validation Bypass |
| Impact | Medium |
| Affected File | `src/middleware/auth.ts:59`, `src/campus-connect/server/app.ts:30` |
| Test Scenario | Cookie-authenticated `POST /api/v1/landlord/kyc` with `Origin: https://evil.cross-site.example` and `X-Requested-With: XMLHttpRequest` |

#### How It Was Fixed
Whenever an `Origin` (or `Referer`) header is present, `isSameOriginMutation` validates it against sanitized `Host`, first `X-Forwarded-Host`, and configured `APP_URL` before allowing cookie-authenticated mutations. Malformed forwarded host headers are rejected by `SAFE_HOST_REGEX`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST` arrives with session cookie, mismatched `Origin`, and `X-Requested-With` | Enters `requireAuth` -> `resolveUserFromRequest` |
| 2 | `isSameOriginMutation` checks `req.headers.origin` first at `src/middleware/auth.ts:66` | `allowedHosts.has('evil.cross-site.example')` returns `false` |
| 3 | Middleware clears user resolution and rejects request | **`401 Authentication required`** |

#### Conclusion
**Fix Verified** - Cross-origin cookie mutations with a mismatched `Origin` are blocked even when `X-Requested-With` is attached.

---

### Concierge System Prompt & Model Allowlist Enforcement

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Controlled AI Configuration & Error Leakage |
| Impact | Medium |
| Affected File | `src/campus-connect/server/routes/aiRoutes.ts:48` |
| Test Scenario | `POST /api/v1/ai/chat` passing custom `systemInstruction` and `modelName: "unapproved-expensive-model"` |

#### How It Was Fixed
The route ignores client `systemInstruction`, enforces `DEFAULT_SYSTEM_INSTRUCTION`, validates `modelName` against `ALLOWED_AI_MODELS`, caps history/text sizes, applies per-IP rate limiting, and hides raw error text in fallback responses.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `POST /api/v1/ai/chat` through `aiChatLimiter` | Rate limit checked |
| 2 | `modelName` checked against `ALLOWED_AI_MODELS`; `systemInstruction` ignored | Falls back to `gemini-3.8-flash` and `DEFAULT_SYSTEM_INSTRUCTION` |
| 3 | Response returns safely without raw SDK error messages | **Handled Safely** |

#### Conclusion
**Fix Verified** - External callers cannot override concierge instructions, select unauthorized models, or read internal SDK errors.

---

### Rate Limiting, Input Bounds & Right-to-Erasure Cookie Cleanup

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Throttling, Unbounded Inputs & Dangling Session Cookie on Erasure |
| Impact | Medium |
| Affected File | `src/middleware/rateLimit.ts`, `src/db/repository.ts:537`, `src/campus-connect/server/routes/authRouter.ts:265` |
| Test Scenario | `GET /api/v1/properties?minPrice=notanumber&maxPrice=99999999999999`, `PATCH` with `pricePerMonth: -5000`, and `DELETE /api/v1/auth/compliance/delete/:userId` |

#### How It Was Fixed
Added sliding-window rate limiting to authentication and public submission routes, bounded numeric filter and update inputs, and cleared the `campusstay_sid` cookie plus dependent property relations during account erasure.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Invalid query params reach `parseBoundedIntParam`; negative rent reaches `updateProperty`; self-erasure reaches `DELETE /compliance/delete/:userId` | Inputs enter validated handlers |
| 2 | Invalid query params safely ignored (`200`); negative rent throws validation error (`400`); self-erasure cascades cleanly and invokes `clearSessionCookie` | Protected from DB failures and stale sessions |
| 3 | Automated verification suite asserts `200`, `400`, and `Max-Age=0` cookie deletion | **Handled Safely** |

#### Conclusion
**Fix Verified** - Automated tests confirm invalid numeric parameters, negative listing updates, and post-erasure session cleanup are all handled cleanly.
