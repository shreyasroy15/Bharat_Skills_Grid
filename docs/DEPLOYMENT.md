# BharatSkill-Grid Deployment Guide

## 1. Managed PostgreSQL Setup
Provision a PostgreSQL database (Neon, Supabase, Render PostgreSQL, or Railway) and obtain your connection string:
```
postgresql://USER:PASSWORD@HOST:5432/bharatskill_grid?sslmode=require
```
Run Drizzle SQL migrations and optional initial seed:
```bash
cd backend
DATABASE_URL="postgresql://..." npm run db:migrate
DATABASE_URL="postgresql://..." npm run db:seed
```

---

## 2. Backend Deployment (Render / Node.js Host)
- **Root Directory**: `backend`
- **Build Command**: `npm install --include=dev && npm run build`
- **Start Command**: `npm run start`
- **Health Check Path**: `/api/v1/health`

Required Backend Environment Variables:
- `NODE_ENV=production`
- `PORT=5000` (or provider default)
- `DATABASE_URL=postgresql://...`
- `FRONTEND_URL=https://your-frontend.vercel.app`
- `BACKEND_URL=https://your-backend.onrender.com`
- `JWT_ACCESS_SECRET=<min-32-char-random-secret>`
- `JWT_REFRESH_SECRET=<min-32-char-random-secret>`
- `COOKIE_SECURE=true`
- Optional Production Integrations:
  - `GEMINI_API_KEY` (for live Gemini 2.5 Flash Voice-to-Bid, translation, and chatbot)
  - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

---

## 3. Frontend Deployment (Vercel)
- **Root Directory**: `frontend` (recommended) — or deploy directly from the repository root, which uses root [vercel.json](../vercel.json) (`installCommand`, `buildCommand`, `outputDirectory: frontend/dist`, and SPA rewrites).
- **Framework Preset**: Vite
- **Build Command**: `npm run build` (when Root Directory is `frontend`)
- **Output Directory**: `dist` (when Root Directory is `frontend`)

Required Frontend Environment Variables:
- `VITE_API_BASE_URL=https://your-backend.onrender.com/api/v1`
- Optional:
  - `VITE_GOOGLE_MAPS_API_KEY=<restricted-browser-maps-key>`
  - `VITE_RAZORPAY_KEY_ID=<razorpay-public-key>`

Ensure `vercel.json` or SPA rewrite rule directs unknown paths to `/index.html` for React Router deep links.
