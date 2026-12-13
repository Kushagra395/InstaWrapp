# InstaWrapp

**InstaWrapp** is a web platform that generates personalized, shareable annual Instagram activity reports from user-authorized data — inspired by Spotify Wrapped.

> **Current Status:** Chunk 1 (Project Foundation & Setup) — core framework, tooling, typed module boundaries, and project documentation are initialized. Feature implementation begins in Chunk 2.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 + `shadcn/ui` (`base-nova` style)
- **Icons:** Lucide React (`lucide-react`)
- **Motion & Animation:** GSAP (`gsap`) & Framer Motion (`framer-motion`)
- **Validation:** Zod (`zod`)
- **Linting:** ESLint (`eslint-config-next`)

---

## Installation

1. **Prerequisites**
   - Node.js `>= 20.x`
   - npm `>= 10.x`

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy the example environment file and populate values as later chunks introduce integrations:

   ```bash
   cp .env.example .env.local
   ```

   `.env.local` is ignored by Git and should never be committed.

---

## Development Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js development server at `http://localhost:3000` |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run check` | Run both TypeScript checks and ESLint |

---

## Health Check

Once the development server is running, verify the App Router API baseline at:

- `GET http://localhost:3000/api/health`

---

## Documentation

- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) — Modular folder layout, module responsibilities, and planned system data flow
- [DEVELOPMENT_PROGRESS.md](./DEVELOPMENT_PROGRESS.md) — Phase tracking, completed setup, upcoming chunks, and current limitations
