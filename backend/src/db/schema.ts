import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  doublePrecision,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

// 1. Users
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 30 }),
    passwordHash: text('password_hash').notNull(),
    role: varchar('role', { length: 24 }).notNull().default('worker'), // worker | client | admin
    activeViewRole: varchar('active_view_role', { length: 24 }).notNull().default('worker'),
    preferredLanguage: varchar('preferred_language', { length: 10 }).notNull().default('en'), // en | bn | hi
    avatarUrl: text('avatar_url'),
    isEmailVerified: boolean('is_email_verified').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    status: varchar('status', { length: 24 }).notNull().default('active'), // active | suspended | pending
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('users_email_idx').on(t.email),
    index('users_role_idx').on(t.role),
  ]
);

// Auth tokens (refresh, email verification, password reset)
export const authTokens = pgTable(
  'auth_tokens',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenType: varchar('token_type', { length: 32 }).notNull(), // refresh | email_verify | password_reset
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    usedAt: timestamp('used_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('auth_tokens_user_idx').on(t.userId),
    uniqueIndex('auth_tokens_hash_idx').on(t.tokenHash),
  ]
);

// 2. Worker Profiles
export const workerProfiles = pgTable(
  'worker_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    headline: varchar('headline', { length: 200 }),
    bio: text('bio'),
    state: varchar('state', { length: 100 }),
    district: varchar('district', { length: 100 }),
    city: varchar('city', { length: 100 }),
    pincode: varchar('pincode', { length: 12 }),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    serviceRadiusKm: integer('service_radius_km').notNull().default(25),
    preferredCategoryId: integer('preferred_category_id'),
    preferredProjectType: varchar('preferred_project_type', { length: 24 }).default('hybrid'), // digital | physical | hybrid
    hourlyRateInr: integer('hourly_rate_inr').default(300),
    minBudgetInr: integer('min_budget_inr').default(500),
    maxBudgetInr: integer('max_budget_inr').default(25000),
    experienceYears: integer('experience_years').default(0),
    languagesSpoken: jsonb('languages_spoken').$type<string[]>().default(['en']),
    portfolioItems: jsonb('portfolio_items')
      .$type<Array<{ id: string; title: string; description: string; imageUrl: string; category?: string }>>()
      .default([]),
    identityVerified: boolean('identity_verified').notNull().default(false),
    skillVerified: boolean('skill_verified').notNull().default(false),
    trustTier: varchar('trust_tier', { length: 24 }).notNull().default('silver'), // silver | gold | diamond
    avgRating: doublePrecision('avg_rating').notNull().default(0),
    totalReviews: integer('total_reviews').notNull().default(0),
    completedProjectsCount: integer('completed_projects_count').notNull().default(0),
    onTimeCompletionRate: integer('on_time_completion_rate').notNull().default(100),
    avgResponseHours: integer('avg_response_hours').notNull().default(4),
    isAvailable: boolean('is_available').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('worker_profiles_user_idx').on(t.userId),
    index('worker_profiles_district_idx').on(t.district),
  ]
);

// 3. Client Profiles
export const clientProfiles = pgTable(
  'client_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationName: varchar('organization_name', { length: 180 }),
    clientType: varchar('client_type', { length: 32 }).notNull().default('individual'), // individual | business | ngo | startup
    bio: text('bio'),
    state: varchar('state', { length: 100 }),
    district: varchar('district', { length: 100 }),
    city: varchar('city', { length: 100 }),
    pincode: varchar('pincode', { length: 12 }),
    website: varchar('website', { length: 255 }),
    isVerifiedClient: boolean('is_verified_client').notNull().default(false),
    avgRating: doublePrecision('avg_rating').notNull().default(0),
    totalReviews: integer('total_reviews').notNull().default(0),
    totalSpentInr: integer('total_spent_inr').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('client_profiles_user_idx').on(t.userId)]
);

// 4. Categories
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    slug: varchar('slug', { length: 100 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    nameBn: varchar('name_bn', { length: 160 }).notNull(),
    nameHi: varchar('name_hi', { length: 160 }).notNull(),
    description: text('description'),
    icon: varchar('icon', { length: 64 }).default('Briefcase'),
    projectMode: varchar('project_mode', { length: 24 }).default('hybrid'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('categories_slug_idx').on(t.slug)]
);

// 5. Skills
export const skills = pgTable(
  'skills',
  {
    id: serial('id').primaryKey(),
    slug: varchar('slug', { length: 100 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    nameBn: varchar('name_bn', { length: 160 }),
    nameHi: varchar('name_hi', { length: 160 }),
    categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('skills_slug_idx').on(t.slug)]
);

// 6. User Skills
export const userSkills = pgTable(
  'user_skills',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    proficiency: varchar('proficiency', { length: 24 }).notNull().default('intermediate'), // beginner | intermediate | expert
    yearsExperience: integer('years_experience').default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('user_skills_unique_idx').on(t.userId, t.skillId)]
);

// 7. Gigs
export const gigs = pgTable(
  'gigs',
  {
    id: serial('id').primaryKey(),
    clientId: integer('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    title: varchar('title', { length: 200 }).notNull(),
    titleBn: varchar('title_bn', { length: 240 }),
    titleHi: varchar('title_hi', { length: 240 }),
    description: text('description').notNull(),
    descriptionBn: text('description_bn'),
    descriptionHi: text('description_hi'),
    projectType: varchar('project_type', { length: 24 }).notNull().default('digital'), // digital | physical | hybrid
    budgetMinInr: integer('budget_min_inr').notNull(),
    budgetMaxInr: integer('budget_max_inr').notNull(),
    state: varchar('state', { length: 100 }).notNull(),
    district: varchar('district', { length: 100 }).notNull(),
    city: varchar('city', { length: 100 }),
    pincode: varchar('pincode', { length: 12 }),
    locationAddress: text('location_address'),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    deadline: timestamp('deadline').notNull(),
    status: varchar('status', { length: 24 }).notNull().default('open'), // open | in_progress | completed | cancelled | paused
    applicantsCount: integer('applicants_count').notNull().default(0),
    isFeatured: boolean('is_featured').notNull().default(false),
    isReported: boolean('is_reported').notNull().default(false),
    milestoneTemplates: jsonb('milestone_templates')
      .$type<Array<{ title: string; deliverables: string; amountInr: number; dueDate?: string }>>()
      .default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('gigs_client_idx').on(t.clientId),
    index('gigs_category_idx').on(t.categoryId),
    index('gigs_district_idx').on(t.district),
    index('gigs_status_idx').on(t.status),
  ]
);

// 8. Gig Skills
export const gigSkills = pgTable(
  'gig_skills',
  {
    id: serial('id').primaryKey(),
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
  },
  (t) => [uniqueIndex('gig_skills_unique_idx').on(t.gigId, t.skillId)]
);

// 9. Bids
export const bids = pgTable(
  'bids',
  {
    id: serial('id').primaryKey(),
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.id, { onDelete: 'cascade' }),
    workerId: integer('worker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    proposedBudgetInr: integer('proposed_budget_inr').notNull(),
    deliveryDays: integer('delivery_days').notNull().default(7),
    proposalText: text('proposal_text').notNull(),
    originalTranscript: text('original_transcript'),
    translatedProposal: text('translated_proposal'),
    inputLanguage: varchar('input_language', { length: 10 }).notNull().default('en'),
    isVoiceBid: boolean('is_voice_bid').notNull().default(false),
    audioAssetId: integer('audio_asset_id'),
    status: varchar('status', { length: 24 }).notNull().default('pending'), // pending | in_progress | accepted | rejected | withdrawn | completed
    statusHistory: jsonb('status_history')
      .$type<Array<{ status: string; timestamp: string; note?: string }>>()
      .default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('bids_gig_idx').on(t.gigId),
    index('bids_worker_idx').on(t.workerId),
    index('bids_status_idx').on(t.status),
  ]
);

// 10. Projects
export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    gigId: integer('gig_id')
      .notNull()
      .references(() => gigs.id, { onDelete: 'cascade' }),
    bidId: integer('bid_id')
      .notNull()
      .references(() => bids.id, { onDelete: 'cascade' }),
    clientId: integer('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workerId: integer('worker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    agreedBudgetInr: integer('agreed_budget_inr').notNull(),
    status: varchar('status', { length: 24 }).notNull().default('active'), // active | submitted | completed | disputed | cancelled
    startedAt: timestamp('started_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('projects_client_idx').on(t.clientId),
    index('projects_worker_idx').on(t.workerId),
    uniqueIndex('projects_bid_idx').on(t.bidId),
  ]
);

// 11. Milestones
export const milestones = pgTable(
  'milestones',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 180 }).notNull(),
    deliverables: text('deliverables').notNull(),
    amountInr: integer('amount_inr').notNull(),
    dueDate: timestamp('due_date'),
    status: varchar('status', { length: 24 }).notNull().default('pending'), // pending | in_progress | submitted | approved | revision_requested | disputed
    proofOfWorkNote: text('proof_of_work_note'),
    proofOfWorkUrl: text('proof_of_work_url'),
    submittedAt: timestamp('submitted_at'),
    approvedAt: timestamp('approved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('milestones_project_idx').on(t.projectId)]
);

// 12. Payments
export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    milestoneId: integer('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
    clientId: integer('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workerId: integer('worker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amountInr: integer('amount_inr').notNull(),
    platformFeeInr: integer('platform_fee_inr').notNull().default(0),
    netWorkerAmountInr: integer('net_worker_amount_inr').notNull(),
    provider: varchar('provider', { length: 32 }).notNull().default('demo_gateway'), // razorpay | demo_gateway
    isDemoMode: boolean('is_demo_mode').notNull().default(true),
    providerOrderId: varchar('provider_order_id', { length: 120 }),
    providerPaymentId: varchar('provider_payment_id', { length: 120 }),
    idempotencyKey: varchar('idempotency_key', { length: 120 }).notNull(),
    status: varchar('status', { length: 24 }).notNull().default('pending'), // pending | initiated | paid | held_by_provider | released | refunded | failed | disputed
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('payments_idempotency_idx').on(t.idempotencyKey),
    index('payments_project_idx').on(t.projectId),
    index('payments_client_idx').on(t.clientId),
    index('payments_worker_idx').on(t.workerId),
  ]
);

// 13. Payouts
export const payouts = pgTable(
  'payouts',
  {
    id: serial('id').primaryKey(),
    workerId: integer('worker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'set null' }),
    amountInr: integer('amount_inr').notNull(),
    method: varchar('method', { length: 32 }).notNull().default('demo_upi'), // upi | bank_transfer | demo_upi
    destinationMasked: varchar('destination_masked', { length: 64 }),
    isDemoMode: boolean('is_demo_mode').notNull().default(true),
    status: varchar('status', { length: 24 }).notNull().default('completed'), // pending | processing | completed | failed
    referenceId: varchar('reference_id', { length: 120 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('payouts_worker_idx').on(t.workerId)]
);

// 14. Transactions
export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'set null' }),
    payoutId: integer('payout_id').references(() => payouts.id, { onDelete: 'set null' }),
    type: varchar('type', { length: 32 }).notNull(), // credit | debit | fee | refund | hold
    amountInr: integer('amount_inr').notNull(),
    description: text('description').notNull(),
    isDemoMode: boolean('is_demo_mode').notNull().default(true),
    status: varchar('status', { length: 24 }).notNull().default('completed'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('transactions_user_idx').on(t.userId)]
);

// 15. Reviews
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    reviewerId: integer('reviewer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    revieweeId: integer('reviewee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(), // 1..5
    comment: text('comment').notNull(),
    isModerated: boolean('is_moderated').notNull().default(false),
    isHidden: boolean('is_hidden').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('reviews_project_reviewer_idx').on(t.projectId, t.reviewerId),
    index('reviews_reviewee_idx').on(t.revieweeId),
  ]
);

// 16. Worker Badges
export const workerBadges = pgTable(
  'worker_badges',
  {
    id: serial('id').primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    nameBn: varchar('name_bn', { length: 140 }).notNull(),
    nameHi: varchar('name_hi', { length: 140 }).notNull(),
    description: text('description').notNull(),
    criteriaSummary: text('criteria_summary').notNull(),
    tier: varchar('tier', { length: 24 }).notNull().default('silver'), // silver | gold | diamond
    icon: varchar('icon', { length: 64 }).default('Award'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('worker_badges_slug_idx').on(t.slug)]
);

// 17. Badge Awards
export const badgeAwards = pgTable(
  'badge_awards',
  {
    id: serial('id').primaryKey(),
    workerId: integer('worker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    badgeId: integer('badge_id')
      .notNull()
      .references(() => workerBadges.id, { onDelete: 'cascade' }),
    awardedReason: text('awarded_reason').notNull(),
    awardedByAdminId: integer('awarded_by_admin_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    awardedAt: timestamp('awarded_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('badge_awards_worker_badge_idx').on(t.workerId, t.badgeId)]
);

// 18. Conversations
export const conversations = pgTable(
  'conversations',
  {
    id: serial('id').primaryKey(),
    participantOneId: integer('participant_one_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    participantTwoId: integer('participant_two_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    gigId: integer('gig_id').references(() => gigs.id, { onDelete: 'set null' }),
    lastMessageAt: timestamp('last_message_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('conversations_p1_idx').on(t.participantOneId),
    index('conversations_p2_idx').on(t.participantTwoId),
  ]
);

// 19. Messages
export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    translatedContent: text('translated_content'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('messages_conversation_idx').on(t.conversationId)]
);

// 20. Notifications
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 48 }).notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    message: text('message').notNull(),
    linkUrl: varchar('link_url', { length: 255 }),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('notifications_user_idx').on(t.userId)]
);

// 21. Disputes
export const disputes = pgTable(
  'disputes',
  {
    id: serial('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    milestoneId: integer('milestone_id').references(() => milestones.id, { onDelete: 'set null' }),
    raisedByUserId: integer('raised_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    evidenceUrl: text('evidence_url'),
    status: varchar('status', { length: 24 }).notNull().default('open'), // open | under_review | resolved_worker | resolved_client | closed
    resolutionNote: text('resolution_note'),
    resolvedByAdminId: integer('resolved_by_admin_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('disputes_status_idx').on(t.status)]
);

// 22. Verification Requests
export const verificationRequests = pgTable(
  'verification_requests',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    verificationType: varchar('verification_type', { length: 32 }).notNull(), // identity | skill | field
    documentLabel: varchar('document_label', { length: 160 }).notNull(),
    evidenceUrl: text('evidence_url'),
    notes: text('notes'),
    status: varchar('status', { length: 24 }).notNull().default('pending'), // pending | approved | rejected
    reviewedByAdminId: integer('reviewed_by_admin_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    reviewNote: text('review_note'),
    reviewedAt: timestamp('reviewed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('verification_requests_status_idx').on(t.status)]
);

// 23. AI Chat Sessions
export const aiChatSessions = pgTable(
  'ai_chat_sessions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assistantRole: varchar('assistant_role', { length: 48 }).notNull().default('rural_gig_guide'),
    language: varchar('language', { length: 10 }).notNull().default('en'),
    title: varchar('title', { length: 180 }).notNull().default('BharatSkill AI Chat'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('ai_chat_sessions_user_idx').on(t.userId)]
);

// 24. AI Chat Messages
export const aiChatMessages = pgTable(
  'ai_chat_messages',
  {
    id: serial('id').primaryKey(),
    sessionId: integer('session_id')
      .notNull()
      .references(() => aiChatSessions.id, { onDelete: 'cascade' }),
    sender: varchar('sender', { length: 16 }).notNull(), // user | assistant
    content: text('content').notNull(),
    isDemoMode: boolean('is_demo_mode').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('ai_chat_messages_session_idx').on(t.sessionId)]
);

// 25. Media Assets
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: serial('id').primaryKey(),
    ownerUserId: integer('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assetType: varchar('asset_type', { length: 32 }).notNull(), // audio_bid | portfolio_image | proof_of_work | verification_doc
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    storageProvider: varchar('storage_provider', { length: 32 }).notNull().default('local'), // local | cloudinary
    url: text('url').notNull(),
    durationSeconds: integer('duration_seconds'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('media_assets_owner_idx').on(t.ownerUserId)]
);

// 26. Audit Logs
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    details: jsonb('details').$type<Record<string, unknown>>().default({}),
    ipAddress: varchar('ip_address', { length: 64 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('audit_logs_actor_idx').on(t.actorUserId),
    index('audit_logs_action_idx').on(t.action),
  ]
);

// Platform Settings (Admin configurable)
export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 100 }).notNull().unique(),
  value: jsonb('value').$type<unknown>().notNull(),
  description: text('description'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
