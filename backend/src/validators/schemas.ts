import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(8).max(30).optional(),
  password: z.string().min(8).max(128),
  role: z.enum(['worker', 'client']),
  preferredLanguage: z.enum(['en', 'bn', 'hi']).default('en'),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  organizationName: z.string().trim().max(180).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  phone: z.string().trim().max(30).optional(),
  preferredLanguage: z.enum(['en', 'bn', 'hi']).optional(),
  activeViewRole: z.enum(['worker', 'client', 'admin']).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  workerProfile: z
    .object({
      headline: z.string().trim().max(200).optional(),
      bio: z.string().trim().max(2000).optional(),
      state: z.string().trim().max(100).optional(),
      district: z.string().trim().max(100).optional(),
      city: z.string().trim().max(100).optional(),
      pincode: z.string().trim().max(12).optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
      serviceRadiusKm: z.number().int().min(1).max(500).optional(),
      preferredCategoryId: z.number().int().positive().nullable().optional(),
      preferredProjectType: z.enum(['digital', 'physical', 'hybrid']).optional(),
      hourlyRateInr: z.number().int().min(50).max(100000).optional(),
      minBudgetInr: z.number().int().min(100).max(500000).optional(),
      maxBudgetInr: z.number().int().min(100).max(5000000).optional(),
      experienceYears: z.number().int().min(0).max(60).optional(),
      languagesSpoken: z.array(z.string()).optional(),
      isAvailable: z.boolean().optional(),
      portfolioItems: z
        .array(
          z.object({
            id: z.string(),
            title: z.string().trim().min(1).max(160),
            description: z.string().trim().max(1000),
            imageUrl: z.string().trim().max(1000),
            category: z.string().optional(),
          })
        )
        .optional(),
    })
    .optional(),
  clientProfile: z
    .object({
      organizationName: z.string().trim().max(180).optional(),
      clientType: z.enum(['individual', 'business', 'ngo', 'startup']).optional(),
      bio: z.string().trim().max(2000).optional(),
      state: z.string().trim().max(100).optional(),
      district: z.string().trim().max(100).optional(),
      city: z.string().trim().max(100).optional(),
      pincode: z.string().trim().max(12).optional(),
      website: z.string().trim().max(255).optional(),
    })
    .optional(),
  skillIds: z.array(z.number().int().positive()).optional(),
});

export const createGigSchema = z.object({
  title: z.string().trim().min(5).max(200),
  titleBn: z.string().trim().max(240).optional(),
  titleHi: z.string().trim().max(240).optional(),
  description: z.string().trim().min(20).max(5000),
  descriptionBn: z.string().trim().max(5000).optional(),
  descriptionHi: z.string().trim().max(5000).optional(),
  categoryId: z.number().int().positive(),
  projectType: z.enum(['digital', 'physical', 'hybrid']),
  budgetMinInr: z.number().int().min(100).max(5000000),
  budgetMaxInr: z.number().int().min(100).max(5000000),
  state: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  city: z.string().trim().max(100).optional(),
  pincode: z.string().trim().max(12).optional(),
  locationAddress: z.string().trim().max(400).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  deadline: z.string().min(4),
  skillIds: z.array(z.number().int().positive()).optional(),
  milestoneTemplates: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(180),
        deliverables: z.string().trim().min(2).max(1000),
        amountInr: z.number().int().min(100),
        dueDate: z.string().optional(),
      })
    )
    .optional(),
});

export const updateGigSchema = createGigSchema.partial().extend({
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled', 'paused']).optional(),
});

export const createBidSchema = z.object({
  proposedBudgetInr: z.number().int().min(100).max(5000000),
  deliveryDays: z.number().int().min(1).max(365),
  proposalText: z.string().trim().min(10).max(4000),
  originalTranscript: z.string().trim().max(4000).optional(),
  translatedProposal: z.string().trim().max(4000).optional(),
  inputLanguage: z.enum(['en', 'bn', 'hi']).default('en'),
  isVoiceBid: z.boolean().default(false),
  audioAssetId: z.number().int().positive().nullable().optional(),
});

export const updateBidStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'accepted', 'rejected', 'withdrawn', 'completed']),
  note: z.string().trim().max(500).optional(),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(2).max(180),
  deliverables: z.string().trim().min(2).max(2000),
  amountInr: z.number().int().min(100).max(5000000),
  dueDate: z.string().optional(),
});

export const submitMilestoneSchema = z.object({
  proofOfWorkNote: z.string().trim().min(5).max(3000),
  proofOfWorkUrl: z.string().trim().max(1000).optional(),
});

export const createPaymentSchema = z.object({
  projectId: z.number().int().positive(),
  milestoneId: z.number().int().positive().optional(),
  amountInr: z.number().int().min(100).max(5000000),
  idempotencyKey: z.string().trim().min(6).max(120),
});

export const verifyPaymentSchema = z.object({
  paymentId: z.number().int().positive(),
  providerOrderId: z.string().trim().min(3),
  providerPaymentId: z.string().trim().min(3),
  providerSignature: z.string().trim().optional(),
  action: z.enum(['hold', 'release']).default('release'),
});

export const aiTranslateSchema = z.object({
  text: z.string().trim().min(1).max(5000),
  sourceLanguage: z.enum(['en', 'bn', 'hi', 'auto']).default('auto'),
  targetLanguage: z.enum(['en', 'bn', 'hi']),
});

export const aiGenerateProposalSchema = z.object({
  transcript: z.string().trim().min(5).max(4000),
  inputLanguage: z.enum(['en', 'bn', 'hi']).default('en'),
  targetLanguage: z.enum(['en', 'bn', 'hi']).default('en'),
  gigId: z.number().int().positive().optional(),
  gigTitle: z.string().trim().max(240).optional(),
});

export const aiChatSchema = z.object({
  sessionId: z.number().int().positive().optional(),
  message: z.string().trim().min(1).max(3000),
  language: z.enum(['en', 'bn', 'hi']).default('en'),
  assistantRole: z
    .enum([
      'rural_gig_guide',
      'contract_project_guide',
      'artisan_assistant',
      'student_career_assistant',
    ])
    .default('rural_gig_guide'),
});

export const createReviewSchema = z.object({
  projectId: z.number().int().positive(),
  revieweeId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000),
});

export const createDisputeSchema = z.object({
  projectId: z.number().int().positive(),
  milestoneId: z.number().int().positive().optional(),
  reason: z.string().trim().min(10).max(2000),
  evidenceUrl: z.string().trim().max(1000).optional(),
});

export const resolveDisputeSchema = z.object({
  status: z.enum(['under_review', 'resolved_worker', 'resolved_client', 'closed']),
  resolutionNote: z.string().trim().min(5).max(2000),
});

export const createVerificationSchema = z.object({
  verificationType: z.enum(['identity', 'skill', 'field']),
  documentLabel: z.string().trim().min(3).max(160),
  evidenceUrl: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(1000).optional(),
});
