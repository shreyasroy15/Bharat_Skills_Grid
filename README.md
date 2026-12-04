# BharatSkill-Grid (भारत स्किल ग्रिड)

> **"Your Skills. Your Language. Your Opportunity."**
>
> *গ্রাম হোক বা শহর—আপনার দক্ষতাকে আয়ে রূপান্তর করুন, মাতৃ ভাষায়।*

BharatSkill-Grid is a full-stack AI-powered hyperlocal and regional freelancing marketplace built for rural students, college students, local artisans, field technicians, and businesses across India—supporting **English**, **বাংলা (Bengali)**, and **हिन्दी (Hindi)**.

---

## Architecture & Tech Stack

- **Frontend (`/frontend`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, React Router v7, TanStack Query, React Hook Form + Zod, Axios, Recharts, Lucide React, `react-i18next`.
- **Backend (`/backend`)**: Node.js, Express 5, TypeScript, Drizzle ORM, PostgreSQL (`pg` for production PostgreSQL, `@electric-sql/pglite` automatic local PostgreSQL fallback), Zod, JWT + HTTP-only secure cookies + refresh token rotation, bcryptjs, Helmet, rate limiting, Multer, `@google/genai` (`gemini-2.5-flash`).
- **Shared (`/shared`)**: Shared TypeScript types, district coordinates, and marketplace constants.
- **Database**: 28 normalized PostgreSQL tables with foreign keys, indexes, SQL migrations (`backend/drizzle/`), and realistic Indian regional seed data (`backend/src/db/seed.ts`).

---

## Quick Local Development

### 1. Environment Setup
Copy `.env.example` to `backend/.env` (and optionally `frontend/.env`):
```bash
cp .env.example backend/.env
```
By default, `DATABASE_URL=pglite://./data/pgdata` runs a real local PostgreSQL engine on disk without needing a separate Postgres server. For an external PostgreSQL server, set `DATABASE_URL=postgresql://user:pass@host:5432/bharatskill_grid`.

### 2. Migrate & Seed Database
```bash
npm run db:migrate
npm run db:seed
```

### 3. Run Backend & Frontend
In two terminals (or run concurrently):
```bash
npm run dev:backend   # http://localhost:5000/api/v1
npm run dev:frontend  # http://localhost:5173
```

### 4. Seeded Demo Accounts
- **Worker (Bengali Artisan)**: `arjun.worker@bharatskillgrid.in` / `Worker@1234`
- **Worker (Student Voice Artist)**: `priya.worker@bharatskillgrid.in` / `Worker@1234`
- **Client (Startup Hirer)**: `saurav.client@bharatskillgrid.in` / `Client@1234`
- **Admin**: `admin@bharatskillgrid.in` / `Admin@1234`

---

## Testing & Verification Commands

```bash
npm run build         # Typechecks & builds both backend and frontend
npm run test:backend  # Runs Supertest + PGlite PostgreSQL API & User Journey A/B/C tests
npm run test:frontend # Runs Vitest + Testing Library component & validation tests
npm --prefix frontend run lint
```

---

## External Services & Demo Mode Disclosures

| Integration | Env Variable(s) | Behavior When Unconfigured (Demo Mode) |
|---|---|---|
| **Google Gemini AI** (`@google/genai`, `gemini-2.5-flash`) | `GEMINI_API_KEY` | Voice-to-Bid transcription, translation, proposal drafting, and BharatSkill AI Assistant run in clearly labelled **Demo Mode** without fabricating fake skills or prices. |
| **Razorpay Payment Gateway** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payment intents, milestone approvals, and payouts operate in clearly labelled **Demo Mode** (`demo_gateway`)—never claiming real monetary transfers or licensed escrow. |
| **Google Maps Platform** | `VITE_GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_API_KEY` | Displays a clean interactive **Location Card** with district/city/PIN coordinates and direct map link. |
| **Email (SMTP) / Cloudinary / WhatsApp** | `SMTP_*`, `CLOUDINARY_*`, `WHATSAPP_*` | Email verification/reset returns demo tokens locally; media uploads store safely in `backend/uploads/`. |

---

## Documentation
- [API Documentation](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
# Bharat_Skills_Grid
