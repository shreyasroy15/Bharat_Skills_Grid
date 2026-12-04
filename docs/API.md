# BharatSkill-Grid REST API v1 Documentation

Base URL: `/api/v1`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```
Paginated endpoints also include:
```json
"pagination": { "page": 1, "limit": 12, "total": 8, "totalPages": 1 }
```

---

## Health
- `GET /api/v1/health` — Returns service status, active database engine (`pg` or `pglite`), and integration mode (`live` vs `demo_mode`).

## Authentication (`/api/v1/auth`)
- `POST /auth/register` — Register `worker` or `client` (hashes password with bcrypt, sets HTTP-only JWT cookies + returns `accessToken`).
- `POST /auth/login` — Authenticate and issue access + refresh cookies & token.
- `POST /auth/logout` — Revoke refresh token and clear cookies.
- `POST /auth/refresh` — Rotate refresh token and issue new access token.
- `POST /auth/verify-email` — Verify email token.
- `POST /auth/forgot-password` — Issue password reset token.
- `POST /auth/reset-password` — Reset password using token.
- `GET /auth/session` — Return authenticated user session.

## Public Discovery & Profiles (`/api/v1`)
- `GET /stats` — Live PostgreSQL counts (registered workers, active gigs, completed projects, total payouts).
- `GET /categories` — All 12 multilingual marketplace categories.
- `GET /skills` — All marketplace skills.
- `GET /badges` — All credibility badge definitions and criteria.
- `GET /workers` — Paginated worker directory (`?q=`, `?district=`).
- `GET /users/me` — Authenticated user profile, worker/client profile, skills, and badges.
- `PATCH /users/me` — Update profile, language, view role, skills, or portfolio items.
- `GET /users/:id` — Public user profile details.
- `POST /verifications` — Submit identity/skill/field verification evidence.
- `GET /verifications/me` — List own verification requests.

## Gigs (`/api/v1/gigs`)
- `GET /gigs` — Search & filter gigs (`?q=`, `?district=`, `?categoryId=`, `?projectType=`, `?minBudget=`, `?maxBudget=`, `?skill=`, `?page=`, `?limit=`).
- `GET /gigs/:id` — Full gig details, client rating, skills, and milestone plan.
- `POST /gigs` — *(Client/Admin)* Create digital/physical/hybrid gig with optional milestones.
- `PATCH /gigs/:id` — *(Owner Client/Admin)* Update gig details or status.
- `DELETE /gigs/:id` — *(Owner Client/Admin)* Delete gig.
- `POST /gigs/:id/report` — Flag gig for admin moderation.

## Bids (`/api/v1`)
- `POST /gigs/:id/bids` — *(Worker)* Submit written or Voice-to-Bid proposal.
- `GET /gigs/:id/bids` — *(Owner Client/Admin)* List proposals for a gig.
- `GET /bids/received` — *(Client)* List all proposals across client's gigs.
- `GET /bids/me` — *(Worker)* Track own bids and status timelines.
- `PATCH /bids/:id/status` — *(Owner Client/Admin)* Update bid status (`pending`, `in_progress`, `accepted`, `rejected`, `completed`). Accepting automatically creates a project and milestones in a transaction.
- `POST /bids/:id/withdraw` — *(Owning Worker)* Withdraw eligible bid.

## Projects & Milestones (`/api/v1`)
- `GET /projects/me` — List authenticated user's projects and milestones.
- `GET /projects/:id` — *(Participants/Admin)* Detailed project view.
- `POST /projects/:id/milestones` — *(Client)* Add milestone.
- `POST /milestones/:id/submit` — *(Assigned Worker)* Submit proof of work.
- `POST /milestones/:id/approve` — *(Client)* Approve milestone and auto-complete project when all milestones are approved.
- `POST /milestones/:id/request-revision` — *(Client)* Request revision.

## Payments & Wallet (`/api/v1`)
- `POST /payments/create` — *(Client)* Idempotent payment intent creation (`idempotencyKey` required; uses Razorpay adapter or labelled Demo Mode).
- `POST /payments/verify` — *(Client)* Verify & hold/release payment inside PostgreSQL transaction.
- `GET /payments/history` — Payment & transaction ledger.
- `POST /payments/:id/refund` — *(Client/Admin)* Refund payment.
- `POST /payments/webhooks/provider` — HMAC-SHA256 verified provider webhook (`x-razorpay-signature`).
- `GET /wallet` — Worker earnings, payouts, and transaction history.

## AI & Recommendations (`/api/v1/ai`, `/api/v1/recommendations`)
- `POST /ai/transcribe` — Transcribe uploaded voice recording (`multipart/form-data`, max 10MB) in `bn`/`hi`/`en` via Gemini 2.5 Flash or Demo Mode.
- `POST /ai/translate` — Translate text between `en`/`bn`/`hi`.
- `POST /ai/generate-proposal` — Format spoken transcript into an editable proposal preserving exact meaning.
- `POST /ai/chat` — Multi-turn regional assistant (`rural_gig_guide`, `contract_project_guide`, `artisan_assistant`, `student_career_assistant`).
- `GET /ai/chat/history` — Fetch user's saved AI chat sessions and messages.
- `GET /recommendations/gigs` — Transparent 100-point heuristic gig recommendations (`heuristic_v1`).

## Messaging, Reviews, Notifications, Disputes & Uploads (`/api/v1`)
- `GET /conversations`, `POST /conversations`, `GET /conversations/:id/messages`, `POST /conversations/:id/messages` — Participant-restricted messaging.
- `POST /reviews`, `GET /users/:id/reviews` — Verified project reviews.
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.
- `POST /disputes` — Raise project dispute.
- `POST /uploads` — Secure image/PDF upload (5MB max, MIME-validated).
- `POST /contact` — Public support inquiry logging.

## Admin (`/api/v1/admin`) — *Strictly Admin Role Only*
- `GET /admin/analytics`
- `GET /admin/users`, `PATCH /admin/users/:id/status`
- `GET /admin/verifications`, `PATCH /admin/verifications/:id`
- `GET /admin/gigs`, `POST /admin/categories`
- `GET /admin/payments`
- `GET /admin/disputes`, `PATCH /admin/disputes/:id`
- `GET /admin/reviews`, `PATCH /admin/reviews/:id/moderate`
- `POST /admin/badges/award`
- `GET /admin/audit-logs`
- `GET /admin/settings`, `PATCH /admin/settings/:key`
