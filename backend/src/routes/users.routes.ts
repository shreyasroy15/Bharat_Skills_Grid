import { Router } from 'express';
import { eq, and, ilike, or, count, sum, desc, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created, paginated } from '../utils/errors.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { updateProfileSchema, createVerificationSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

// Public live platform stats (derived strictly from PostgreSQL)
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [
      [{ value: registeredWorkers }],
      [{ value: registeredClients }],
      [{ value: activeGigs }],
      [{ value: completedProjects }],
      [{ value: totalPayoutsRaw }],
    ] = await Promise.all([
      db.select({ value: count() }).from(schema.users).where(eq(schema.users.role, 'worker')),
      db.select({ value: count() }).from(schema.users).where(eq(schema.users.role, 'client')),
      db.select({ value: count() }).from(schema.gigs).where(eq(schema.gigs.status, 'open')),
      db.select({ value: count() }).from(schema.projects).where(eq(schema.projects.status, 'completed')),
      db
        .select({ value: sum(schema.payouts.amountInr) })
        .from(schema.payouts)
        .where(eq(schema.payouts.status, 'completed')),
    ]);

    return ok(res, {
      registeredWorkers,
      registeredClients,
      activeGigs,
      completedProjects,
      totalPayoutsInr: Number(totalPayoutsRaw || 0),
      source: 'postgresql_live',
    });
  })
);

// Public categories & skills
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.categories)
      .where(eq(schema.categories.isActive, true))
      .orderBy(schema.categories.id);
    return ok(res, rows);
  })
);

router.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.select().from(schema.skills).orderBy(schema.skills.nameEn);
    return ok(res, rows);
  })
);

router.get(
  '/badges',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.workerBadges)
      .where(eq(schema.workerBadges.isActive, true));
    return ok(res, rows);
  })
);

// Public Worker Directory
router.get(
  '/workers',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = [eq(schema.users.role, 'worker'), eq(schema.users.isActive, true)];
    if (district) {
      conditions.push(ilike(schema.workerProfiles.district, `%${district}%`));
    }
    if (search) {
      conditions.push(
        or(
          ilike(schema.users.name, `%${search}%`),
          ilike(schema.workerProfiles.headline, `%${search}%`),
          ilike(schema.workerProfiles.bio, `%${search}%`)
        )!
      );
    }

    const rows = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        avatarUrl: schema.users.avatarUrl,
        preferredLanguage: schema.users.preferredLanguage,
        headline: schema.workerProfiles.headline,
        bio: schema.workerProfiles.bio,
        state: schema.workerProfiles.state,
        district: schema.workerProfiles.district,
        city: schema.workerProfiles.city,
        hourlyRateInr: schema.workerProfiles.hourlyRateInr,
        experienceYears: schema.workerProfiles.experienceYears,
        trustTier: schema.workerProfiles.trustTier,
        identityVerified: schema.workerProfiles.identityVerified,
        skillVerified: schema.workerProfiles.skillVerified,
        avgRating: schema.workerProfiles.avgRating,
        totalReviews: schema.workerProfiles.totalReviews,
        completedProjectsCount: schema.workerProfiles.completedProjectsCount,
        languagesSpoken: schema.workerProfiles.languagesSpoken,
        isAvailable: schema.workerProfiles.isAvailable,
      })
      .from(schema.users)
      .innerJoin(schema.workerProfiles, eq(schema.users.id, schema.workerProfiles.userId))
      .where(and(...conditions))
      .orderBy(desc(schema.workerProfiles.avgRating))
      .limit(limit)
      .offset((page - 1) * limit);

    const workerIds = rows.map((r) => r.id);
    const [skillLinks, badgeLinks] = workerIds.length
      ? await Promise.all([
          db
            .select({
              userId: schema.userSkills.userId,
              skillId: schema.skills.id,
              nameEn: schema.skills.nameEn,
              nameBn: schema.skills.nameBn,
              nameHi: schema.skills.nameHi,
            })
            .from(schema.userSkills)
            .innerJoin(schema.skills, eq(schema.userSkills.skillId, schema.skills.id))
            .where(inArray(schema.userSkills.userId, workerIds)),
          db
            .select({
              workerId: schema.badgeAwards.workerId,
              slug: schema.workerBadges.slug,
              nameEn: schema.workerBadges.nameEn,
              tier: schema.workerBadges.tier,
              awardedReason: schema.badgeAwards.awardedReason,
            })
            .from(schema.badgeAwards)
            .innerJoin(schema.workerBadges, eq(schema.badgeAwards.badgeId, schema.workerBadges.id))
            .where(inArray(schema.badgeAwards.workerId, workerIds)),
        ])
      : [[], []];

    const enriched = rows.map((w) => ({
      ...w,
      skills: skillLinks.filter((s) => s.userId === w.id),
      badges: badgeLinks.filter((b) => b.workerId === w.id),
    }));

    return paginated(res, enriched, { page, limit, total: enriched.length });
  })
);

// Authenticated current user full profile
router.get(
  '/users/me',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const [user] = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        phone: schema.users.phone,
        role: schema.users.role,
        activeViewRole: schema.users.activeViewRole,
        preferredLanguage: schema.users.preferredLanguage,
        avatarUrl: schema.users.avatarUrl,
        isEmailVerified: schema.users.isEmailVerified,
        status: schema.users.status,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .limit(1);

    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

    const [workerProfile] = await db
      .select()
      .from(schema.workerProfiles)
      .where(eq(schema.workerProfiles.userId, userId))
      .limit(1);

    const [clientProfile] = await db
      .select()
      .from(schema.clientProfiles)
      .where(eq(schema.clientProfiles.userId, userId))
      .limit(1);

    const skillsList = await db
      .select({
        skillId: schema.skills.id,
        slug: schema.skills.slug,
        nameEn: schema.skills.nameEn,
        nameBn: schema.skills.nameBn,
        nameHi: schema.skills.nameHi,
        proficiency: schema.userSkills.proficiency,
      })
      .from(schema.userSkills)
      .innerJoin(schema.skills, eq(schema.userSkills.skillId, schema.skills.id))
      .where(eq(schema.userSkills.userId, userId));

    const badgesList = await db
      .select({
        id: schema.badgeAwards.id,
        slug: schema.workerBadges.slug,
        nameEn: schema.workerBadges.nameEn,
        nameBn: schema.workerBadges.nameBn,
        nameHi: schema.workerBadges.nameHi,
        tier: schema.workerBadges.tier,
        criteriaSummary: schema.workerBadges.criteriaSummary,
        awardedReason: schema.badgeAwards.awardedReason,
        awardedAt: schema.badgeAwards.awardedAt,
      })
      .from(schema.badgeAwards)
      .innerJoin(schema.workerBadges, eq(schema.badgeAwards.badgeId, schema.workerBadges.id))
      .where(eq(schema.badgeAwards.workerId, userId));

    return ok(res, {
      user,
      workerProfile: workerProfile ?? null,
      clientProfile: clientProfile ?? null,
      skills: skillsList,
      badges: badgesList,
    });
  })
);

router.patch(
  '/users/me',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = updateProfileSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;

    await db.transaction(async (tx) => {
      const userUpdate: Record<string, unknown> = { updatedAt: new Date() };
      if (body.name !== undefined) userUpdate.name = body.name;
      if (body.phone !== undefined) userUpdate.phone = body.phone;
      if (body.preferredLanguage !== undefined) userUpdate.preferredLanguage = body.preferredLanguage;
      if (body.avatarUrl !== undefined) userUpdate.avatarUrl = body.avatarUrl;
      if (body.activeViewRole !== undefined && req.user!.role !== 'admin') {
        if (body.activeViewRole === 'worker' || body.activeViewRole === 'client') {
          userUpdate.activeViewRole = body.activeViewRole;
        }
      }

      await tx.update(schema.users).set(userUpdate).where(eq(schema.users.id, userId));

      if (body.workerProfile) {
        const [existingWp] = await tx
          .select()
          .from(schema.workerProfiles)
          .where(eq(schema.workerProfiles.userId, userId))
          .limit(1);
        if (existingWp) {
          await tx
            .update(schema.workerProfiles)
            .set({ ...body.workerProfile, updatedAt: new Date() })
            .where(eq(schema.workerProfiles.userId, userId));
        } else {
          await tx.insert(schema.workerProfiles).values({
            userId,
            ...body.workerProfile,
          });
        }
      }

      if (body.clientProfile) {
        const [existingCp] = await tx
          .select()
          .from(schema.clientProfiles)
          .where(eq(schema.clientProfiles.userId, userId))
          .limit(1);
        if (existingCp) {
          await tx
            .update(schema.clientProfiles)
            .set({ ...body.clientProfile, updatedAt: new Date() })
            .where(eq(schema.clientProfiles.userId, userId));
        } else {
          await tx.insert(schema.clientProfiles).values({
            userId,
            ...body.clientProfile,
          });
        }
      }

      if (body.skillIds) {
        await tx.delete(schema.userSkills).where(eq(schema.userSkills.userId, userId));
        if (body.skillIds.length > 0) {
          await tx.insert(schema.userSkills).values(
            body.skillIds.map((skillId) => ({
              userId,
              skillId,
              proficiency: 'intermediate',
            }))
          );
        }
      }
    });

    await logAudit({
      actorUserId: userId,
      action: 'profile_updated',
      entityType: 'user',
      entityId: userId,
      ipAddress: req.ip,
    });

    return ok(res, { updated: true }, 'Profile updated successfully.');
  })
);

router.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid user ID.', 400, 'INVALID_ID');
    }

    const db = getDb();
    const [user] = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        role: schema.users.role,
        avatarUrl: schema.users.avatarUrl,
        preferredLanguage: schema.users.preferredLanguage,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1);

    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const [workerProfile] = await db
      .select()
      .from(schema.workerProfiles)
      .where(eq(schema.workerProfiles.userId, id))
      .limit(1);

    const [clientProfile] = await db
      .select()
      .from(schema.clientProfiles)
      .where(eq(schema.clientProfiles.userId, id))
      .limit(1);

    const skillsList = await db
      .select({
        id: schema.skills.id,
        nameEn: schema.skills.nameEn,
        nameBn: schema.skills.nameBn,
        nameHi: schema.skills.nameHi,
      })
      .from(schema.userSkills)
      .innerJoin(schema.skills, eq(schema.userSkills.skillId, schema.skills.id))
      .where(eq(schema.userSkills.userId, id));

    const badgesList = await db
      .select({
        slug: schema.workerBadges.slug,
        nameEn: schema.workerBadges.nameEn,
        tier: schema.workerBadges.tier,
        awardedReason: schema.badgeAwards.awardedReason,
        awardedAt: schema.badgeAwards.awardedAt,
      })
      .from(schema.badgeAwards)
      .innerJoin(schema.workerBadges, eq(schema.badgeAwards.badgeId, schema.workerBadges.id))
      .where(eq(schema.badgeAwards.workerId, id));

    return ok(res, {
      user,
      workerProfile: workerProfile ?? null,
      clientProfile: clientProfile ?? null,
      skills: skillsList,
      badges: badgesList,
    });
  })
);

// Worker Verification Requests
router.post(
  '/verifications',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createVerificationSchema.parse(req.body);
    const db = getDb();

    const [inserted] = await db
      .insert(schema.verificationRequests)
      .values({
        userId: req.user!.sub,
        verificationType: body.verificationType,
        documentLabel: body.documentLabel,
        evidenceUrl: body.evidenceUrl ?? null,
        notes: body.notes ?? null,
        status: 'pending',
      })
      .returning();

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'verification_requested',
      entityType: 'verification_request',
      entityId: inserted.id,
      details: { type: body.verificationType },
    });

    return created(res, inserted, 'Verification request submitted for admin review.');
  })
);

router.get(
  '/verifications/me',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.verificationRequests)
      .where(eq(schema.verificationRequests.userId, req.user!.sub))
      .orderBy(desc(schema.verificationRequests.createdAt));
    return ok(res, rows);
  })
);

export default router;
