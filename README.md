# InstaWrapp

**InstaWrapp** is a web platform that generates personalized, shareable annual Instagram activity reports from user-authorized data — inspired by Spotify Wrapped.

> **Current Status:** Chunk 4 (Database & Backend Foundation) — Neon PostgreSQL, Prisma 7 ORM + initial migration, independent email magic-link auth, AES-256-GCM token encryption, atomic data deletion, and `/api/health` database probing are implemented and verified.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **Language:** TypeScript (strict mode)
- **Database & ORM:** Neon PostgreSQL + Prisma 7 (`@prisma/adapter-pg`, `pg`)
- **Validation:** Zod (`zod`)
- **Styling:** Tailwind CSS v4 + `shadcn/ui` (`base-nova` style)
- **Icons & Motion:** Lucide React (`lucide-react`), Framer Motion (`framer-motion`), GSAP (`gsap`)
- **Linting & Tests:** ESLint (`eslint-config-next`), Node test runner via `tsx`

---

## Installation & Environment Setup

1. **Prerequisites**
   - Node.js `>= 20.19.x`
   - npm `>= 10.x`
   - A Neon PostgreSQL project (`.env.local` populated via `neon init` or `.env.example`)

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env.local` (if not already populated by `neon init`) and configure secrets:

   ```bash
   cp .env.example .env.local
   ```

   Required variables:
   - `DATABASE_URL` & `DATABASE_URL_UNPOOLED` — Neon PostgreSQL connection strings
   - `AUTH_SECRET` — 32+ character secret for HMAC-SHA256 token hashing (`openssl rand -hex 32`)
   - `TOKEN_ENCRYPTION_KEY` — 32-byte key (64 hex chars or 44-char base64) for AES-256-GCM OAuth token encryption (`openssl rand -hex 32`)
   - `TOKEN_ENCRYPTION_KEY_VERSION` — Active encryption key version (defaults to `1`)
   - `RESEND_API_KEY` & `EMAIL_FROM` — Required for live email magic-link delivery via Resend

   `.env.local` is ignored by Git and must never be committed.

4. **Generate Prisma client & apply migrations**

   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   ```

---

## Development Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js development server at `http://localhost:3000` |
| `npm run build` | Generate Prisma client and create an optimized production build |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run check` | Run both TypeScript checks and ESLint |
| `npm test` | Run unit and Neon PostgreSQL integration tests (`tsx --test`) |
| `npm run db:generate` | Regenerate Prisma Client into `src/generated/prisma` |
| `npm run db:migrate` | Create and apply development migrations (`prisma migrate dev`) |
| `npm run db:status` | Check Prisma migration status against Neon |

---

## Backend Endpoints (Chunk 4)

- `GET /api/health` — Application & live Neon `SELECT 1` connectivity check (never exposes credentials)
- `POST /api/auth/magic-link/request` — Request single-use sign-in link (requires `RESEND_API_KEY` & `EMAIL_FROM`)
- `GET /api/auth/magic-link/verify` — Verify magic-link token and issue HTTP-only session cookie
- `GET /api/auth/session` — Inspect current authenticated session (`401` if unauthenticated)
- `POST /api/auth/logout` — Revoke session and clear cookie
- `DELETE /api/privacy/data` — Protected endpoint to delete imported/connected data or full user account

---

## Documentation

- [DATA_SOURCE_RESEARCH.md](./DATA_SOURCE_RESEARCH.md) — Official Meta API & Instagram ZIP export capabilities
- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) — Modular repository layout
- [BACKEND_ARCHITECTURE.md](./BACKEND_ARCHITECTURE.md) — Backend modules & analytics plan
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — PostgreSQL + Prisma schema design
- [UNIFIED_DATA_MODEL.md](./UNIFIED_DATA_MODEL.md) — Normalized activity & metric provenance contracts
- [API_CONTRACTS.md](./API_CONTRACTS.md) — Proposed internal API specifications
- [SECURITY_DESIGN.md](./SECURITY_DESIGN.md) — Encryption, ZIP security, and data-deletion controls
- [DEVELOPMENT_PROGRESS.md](./DEVELOPMENT_PROGRESS.md) — Phase tracking and verification notes
