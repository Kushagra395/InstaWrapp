# InstaWrapp — Development Progress

## Current Phase

**Phase / Chunk 4: Database & Backend Foundation** — **Completed (Awaiting Review)**

---

## Completed Work

### Chunk 4: Database & Backend Foundation
- **Live Neon Connectivity & Connection Normalization**
  - Verified live `SELECT 1` connectivity against Neon PostgreSQL (`little-butterfly-32868472`) before writing schema/migrations.
  - Diagnosed and fixed `pg` timeout caused by `channel_binding=require` against Neon `-pooler` endpoints via `normalizeNeonConnectionString()` in `src/config/env.ts` (without modifying `.env.local`).
- **Prisma 7 ORM & Initial Migration (`prisma/schema.prisma`, `prisma.config.ts`)**
  - Implemented all 10 planned models (`User`, `ConnectedInstagramAccount`, `OAuthToken`, `DataImportSession`, `UploadedArchiveMetadata`, `NormalizedActivity`, `MediaRecord`, `MonthlyActivitySummary`, `AnalyticsResult`, `WrappedReport`) plus `AuthSession` and `MagicLinkToken` for independent email magic-link authentication.
  - Added `emailVerifiedAt` to `User` and omitted redundant indexes already covered by `@unique`.
  - Created and applied migration `20261213082247_init` cleanly against Neon PostgreSQL (`Database schema is up to date!`).
  - Implemented server-only singleton Prisma client (`src/lib/db/prisma.ts`) using `@prisma/adapter-pg` and `checkDatabaseHealth()`.
- **Independent Email Magic-Link Auth (`src/lib/auth/`)**
  - Implemented opaque token generation & HMAC-SHA256 hashing (`tokens.ts`), atomic magic-link registration/login verification (`service.ts`), HTTP-only `SameSite=Lax` cookie helpers + `requireAuthSession()` guard (`cookies.ts`), and `ResendMagicLinkMailer` (`mailer.ts` — fails explicitly with `503 EMAIL_PROVIDER_NOT_CONFIGURED` when unconfigured rather than faking delivery).
  - Created API routes: `POST /api/auth/magic-link/request`, `GET /api/auth/magic-link/verify`, `GET /api/auth/session`, `POST /api/auth/logout`.
- **AES-256-GCM Token Encryption (`src/lib/crypto/token-encryption.ts`)**
  - Implemented server-only AES-256-GCM encryption/decryption with random 96-bit IVs, GCM authentication tag verification, strict 32-byte key validation, and `keyVersion` rotation support.
- **Atomic Data Deletion (`src/lib/privacy/deletion.ts`, `DELETE /api/privacy/data`)**
  - Implemented `deleteImportedAndConnectedData(userId)` and `deleteUserAccountAndAllData(userId)` inside Prisma transactions, exposed via session-protected `DELETE /api/privacy/data`.
- **Health Endpoint & Automated Tests**
  - Updated `GET /api/health` (`src/app/api/health/route.ts`) to probe Neon PostgreSQL via `SELECT 1` without revealing secrets.
  - Added `tests/token-encryption.test.ts` and `tests/backend-integration.test.ts` covering all 9 verification areas (`npm test`).

### Earlier Completed Chunks
- **Chunk 1:** Project foundation, Next.js 16 + TypeScript + Tailwind v4 + `shadcn/ui`, modular folder boundaries.
- **Chunk 2:** Dark-first responsive frontend (`/`, `/connect`, `/connect/instagram`, `/connect/upload`, `/privacy`).
- **Chunk 3:** Instagram data source research and full backend/database/security/API architecture documentation.

---

## Pending Work (Future Chunks)

- **Chunk 5 (Recommended Next):** Implement safe streaming ZIP extraction (`src/lib/extraction/`) and Zod-validated JSON parsers (`src/lib/parsers/`), wired to `/api/imports/zip/*` and `ZipUploadPanel`.
- Implement Meta / Instagram OAuth routes and Graph API adapter (`src/lib/instagram/`) using the Chunk 4 `OAuthToken` vault and AES-256-GCM encryption utilities.
- Implement unified normalization (`src/lib/normalization/`) and deterministic Wrapped analytics calculations (`src/lib/analytics/`).
- Build final Wrapped animated cards and GSAP storytelling timeline in `src/app/(wrapped)/` (Chunk 8).

---

## Configuration & Known Limitations (Chunk 4)

- **Pending Secrets in `.env.local`:** `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY`, `RESEND_API_KEY`, and `EMAIL_FROM` are documented in `.env.example` and must be configured in `.env.local` before sending live magic-link emails or encrypting live OAuth tokens in runtime routes.
- **Email Delivery:** Magic-link delivery uses Resend (`RESEND_API_KEY` + `EMAIL_FROM`). Until configured, `POST /api/auth/magic-link/request` returns HTTP `503 EMAIL_PROVIDER_NOT_CONFIGURED` instead of faking delivery.
- **Rate Limiting:** Inbound endpoint rate limiting (documented in `SECURITY_DESIGN.md`) is not yet enforced at middleware/route level and should be added before public exposure.
- **Out-of-Scope Placeholders:** Instagram OAuth, Meta API calls, ZIP extraction, JSON parsing, normalization, and Wrapped analytics remain unimplemented by design for Chunk 4.
