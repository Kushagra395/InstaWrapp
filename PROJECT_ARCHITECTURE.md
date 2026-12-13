# InstaWrapp — Project Architecture

This document defines the modular architecture established in **Chunk 1** and outlines how frontend, backend, and data-processing layers will communicate as features are built in subsequent phases.

---

## 1. Folder Structure

```text
InstaWrapp/
├── .env.example                  # Documented environment variable template
├── .gitignore                    # Ignores .env.local, build outputs, dependencies
├── components.json               # shadcn/ui configuration
├── eslint.config.mjs             # ESLint flat config (Next.js + TypeScript)
├── next.config.ts                # Next.js configuration
├── package.json                  # Dependencies & developer scripts
├── tsconfig.json                 # Strict TypeScript compiler configuration
├── README.md                     # Project overview & setup guide
├── PROJECT_ARCHITECTURE.md       # Architecture reference (this file)
├── DEVELOPMENT_PROGRESS.md       # Milestone & phase tracker
└── src/
    ├── app/                      # Next.js App Router (pages, layouts, API routes)
    │   ├── (marketing)/          # Reserved route group for public/landing routes
    │   ├── (wrapped)/            # Reserved route group for interactive Wrapped playback
    │   ├── api/
    │   │   └── health/
    │   │       └── route.ts      # Runtime health-check API route
    │   ├── globals.css           # Tailwind CSS v4 & shadcn/ui theme tokens
    │   ├── layout.tsx            # Root application layout & font setup
    │   └── page.tsx              # Minimal Chunk 1 foundation status view
    ├── components/
    │   ├── layout/               # App shell, navigation, and structural containers
    │   ├── shared/               # Cross-feature reusable UI primitives
    │   └── ui/                   # shadcn/ui generated base components
    ├── config/
    │   ├── env.ts                # Zod-validated client/server environment helpers
    │   ├── site.ts               # Static site metadata and canonical route paths
    │   └── index.ts              # Config barrel exports
    ├── hooks/                    # Client-side React hooks
    ├── lib/
    │   ├── analytics/            # Pure statistical calculations for Wrapped insights
    │   ├── auth/                 # Authentication & session adapter interfaces
    │   ├── db/                   # Persistence & repository interfaces
    │   ├── extraction/           # Authorized archive/API extraction boundaries
    │   ├── instagram/            # Instagram API integration interfaces
    │   ├── parsers/              # Zod schemas & JSON export normalization parsers
    │   ├── utils/                # Shared domain-agnostic utilities & error types
    │   └── utils.ts              # shadcn/ui `cn` class-name utility
    └── types/
        ├── analytics.ts          # Wrapped report & metric type definitions
        ├── instagram.ts          # Normalized Instagram activity type definitions
        └── index.ts              # Shared type barrel exports
```

---

## 2. Purpose of Major Modules

| Module | Responsibility |
| :--- | :--- |
| `src/app/` | HTTP entrypoints, App Router layouts, route groups, and REST/JSON API route handlers. Keeps routing thin by delegating business logic to `src/lib/`. |
| `src/components/ui/` | Low-level accessible UI primitives managed by `shadcn/ui`. |
| `src/components/layout/` & `shared/` | Composable layout shells and cross-cutting UI widgets decoupled from domain data fetching. |
| `src/config/` | Single source of truth for Zod-validated environment variables (`env.ts`) and static route/app metadata (`site.ts`). |
| `src/hooks/` | Reusable React hooks for client state, playback timing, and GSAP/Framer Motion orchestration. |
| `src/lib/auth/` | Session verification and OAuth provider contracts. Isolates authentication mechanics from UI and analytics. |
| `src/lib/instagram/` | Adapter ports for official Instagram/Meta APIs so external API changes remain isolated to one layer. |
| `src/lib/extraction/` | Ingestion pipeline for reading authorized user exports (e.g., ZIP archives) or API payloads into raw file entries. |
| `src/lib/parsers/` | Strict Zod validation and normalization of heterogeneous Instagram JSON export structures into canonical `src/types/` records. |
| `src/lib/analytics/` | Pure, deterministic calculation functions that transform normalized records into annual Wrapped metrics without side effects. |
| `src/lib/db/` | Repository interfaces for persisting report metadata, user sessions, or shareable Wrapped snapshots in later phases. |
| `src/lib/utils/` | Typed error classes (`AppError`), exhaustiveness guards (`assertNever`), and shared helpers. |
| `src/types/` | Framework-agnostic TypeScript interfaces shared across frontend components, API handlers, and processing modules. |

---

## 3. Planned System Architecture

```text
[ Browser / Client UI (Next.js + Framer Motion + GSAP) ]
                        │
                        ▼
        [ Next.js App Router & API Routes ]
           │            │             │
           ▼            ▼             ▼
    [ lib/auth ] [ lib/instagram ] [ lib/db ]
                        │
                        ▼
               [ lib/extraction ]
                        │
                        ▼
                [ lib/parsers ]   (Zod validation + normalization)
                        │
                        ▼
               [ lib/analytics ]  (Pure Wrapped metric computation)
                        │
                        ▼
        [ Typed WrappedReport Output (src/types) ]
```

---

## 4. Module Communication Rules

1. **Unidirectional Dependency Flow:**
   - `src/app/` and `src/components/` may import from `src/config/`, `src/hooks/`, `src/types/`, and `src/lib/`.
   - `src/lib/analytics/` must remain pure (no direct database, HTTP, or React dependencies) and operate solely on `src/types/` models.
   - `src/lib/parsers/` validates raw unknown inputs using Zod schemas before passing typed objects downstream.
   - `src/lib/instagram/` and `src/lib/db/` sit behind explicit TypeScript port interfaces so concrete providers can be swapped or tested cleanly.
2. **Environment Safety:**
   - Server-only secrets (`AUTH_SECRET`, `INSTAGRAM_CLIENT_SECRET`, `DATABASE_URL`) are validated exclusively via `getServerEnv()` in `src/config/env.ts`, which guards against accidental browser invocation.
3. **Type-First Contracts:**
   - Cross-layer payloads are declared in `src/types/` so frontend visualization components and backend calculation pipelines share compile-time guarantees.
