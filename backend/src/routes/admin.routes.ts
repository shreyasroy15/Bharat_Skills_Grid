import { Router } from 'express';
import { eq, count, sum, desc } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { resolveDisputeSchema } from '../validators/schemas.js';
import { createNotification, logAudit } from '../utils/audit.js';

const router = Router();

// All admin endpoints strictly require server-side admin role verification
router.use(authenticate, requireRole('admin'));

router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const db = getDb();

    const [
      [{ totalUsers }],
      [{ totalWorkers }],
      [{ totalClients }],
      [{ totalGigs }],
      [{ activeGigs }],
      [{ activeProjects }],
      [{ completedProjects }],
      [{ pendingVerifications }],
      [{ openDisputes }],
      [{ reportedGigs }],
      [{ totalVolumeRaw }],
      [{ totalFeesRaw }],
      recentUsers,
      recentAudits,
      categoryDistribution,
    ] = await Promise.all([
      db.select({ totalUsers: count() }).from(schema.users),
      db.select({ totalWorkers: count() }).from(schema.users).where(eq(schema.users.role, 'worker')),
      db.select({ totalClients: count() }).from(schema.users).where(eq(schema.users.role, 'client')),
      db.select({ totalGigs: count() }).from(schema.gigs),
      db.select({ activeGigs: count() }).from(schema.gigs).where(eq(schema.gigs.status, 'open')),
      db.select({ activeProjects: count() }).from(schema.projects).where(eq(schema.projects.status, 'active')),
      db.select({ completedProjects: count() }).from(schema.projects).where(eq(schema.projects.status, 'completed')),
      db
        .select({ pendingVerifications: count() })
        .from(schema.verificationRequests)
        .where(eq(schema.verificationRequests.status, 'pending')),
      db.select({ openDisputes: count() }).from(schema.disputes).where(eq(schema.disputes.status, 'open')),
      db.select({ reportedGigs: count() }).from(schema.gigs).where(eq(schema.gigs.isReported, true)),
      db.select({ totalVolumeRaw: sum(schema.payments.amountInr) }).from(schema.payments),
      db.select({ totalFeesRaw: sum(schema.payments.platformFeeInr) }).from(schema.payments),
      db
        .select({
          id: schema.users.id,
          name: schema.users.name,
          email: schema.users.email,
          role: schema.users.role,
          status: schema.users.status,
          createdAt: schema.users.createdAt,
        })
        .from(schema.users)
        .orderBy(desc(schema.users.createdAt))
        .limit(8),
      db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(15),
      db
        .select({
          categoryName: schema.categories.nameEn,
          gigsCount: count(schema.gigs.id),
        })
        .from(schema.categories)
        .leftJoin(schema.gigs, eq(schema.categories.id, schema.gigs.categoryId))
        .groupBy(schema.categories.id, schema.categories.nameEn),
    ]);

    return ok(res, {
      summary: {
        totalUsers,
        totalWorkers,
        totalClients,
        totalGigs,
        activeGigs,
        activeProjects,
        completedProjects,
        pendingVerifications,
        openDisputes,
        reportedGigs,
        totalPaymentVolumeInr: Number(totalVolumeRaw || 0),
        platformCommissionInr: Number(totalFeesRaw || 0),
      },
      recentUsers,
      recentAudits,
      categoryDistribution,
    });
  })
);

router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const usersList = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        phone: schema.users.phone,
        role: schema.users.role,
        status: schema.users.status,
        isActive: schema.users.isActive,
        isEmailVerified: schema.users.isEmailVerified,
        preferredLanguage: schema.users.preferredLanguage,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .orderBy(desc(schema.users.createdAt));

    const [workerProfs, clientProfs] = await Promise.all([
      db.select().from(schema.workerProfiles),
      db.select().from(schema.clientProfiles),
    ]);

    const wpMap = Object.fromEntries(workerProfs.map((w) => [w.userId, w]));
    const cpMap = Object.fromEntries(clientProfs.map((c) => [c.userId, c]));

    return ok(
      res,
      usersList.map((u) => ({
        ...u,
        workerProfile: wpMap[u.id] ?? null,
        clientProfile: cpMap[u.id] ?? null,
      }))
    );
  })
);

router.patch(
  '/users/:id/status',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const targetId = Number(req.params.id);
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    if (!['active', 'suspended', 'pending'].includes(status)) {
      throw new AppError('Invalid status value.', 400, 'INVALID_STATUS');
    }
    if (targetId === req.user!.sub && status === 'suspended') {
      throw new AppError('Admins cannot suspend their own account.', 400, 'CANNOT_SUSPEND_SELF');
    }

    const db = getDb();
    const [updated] = await db
      .update(schema.users)
      .set({
        status,
        isActive: status === 'active',
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, targetId))
      .returning({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        role: schema.users.role,
        status: schema.users.status,
        isActive: schema.users.isActive,
      });

    if (!updated) throw new AppError('User not found.', 404, 'NOT_FOUND');

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_user_status_updated',
      entityType: 'user',
      entityId: targetId,
      details: { status },
    });

    return ok(res, updated, `User status set to ${status}.`);
  })
);

router.get(
  '/verifications',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select({
        verification: schema.verificationRequests,
        userName: schema.users.name,
        userEmail: schema.users.email,
        userRole: schema.users.role,
      })
      .from(schema.verificationRequests)
      .innerJoin(schema.users, eq(schema.verificationRequests.userId, schema.users.id))
      .orderBy(desc(schema.verificationRequests.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.verification,
        userName: r.userName,
        userEmail: r.userEmail,
        userRole: r.userRole,
      }))
    );
  })
);

router.patch(
  '/verifications/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const status = req.body?.status;
    const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote : '';
    if (!['approved', 'rejected'].includes(status)) {
      throw new AppError('Status must be approved or rejected.', 400, 'INVALID_STATUS');
    }

    const db = getDb();
    const [verReq] = await db
      .select()
      .from(schema.verificationRequests)
      .where(eq(schema.verificationRequests.id, id))
      .limit(1);

    if (!verReq) throw new AppError('Verification request not found.', 404, 'NOT_FOUND');

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(schema.verificationRequests)
        .set({
          status,
          reviewNote,
          reviewedByAdminId: req.user!.sub,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.verificationRequests.id, id))
        .returning();

      if (status === 'approved') {
        if (verReq.verificationType === 'identity') {
          await tx
            .update(schema.workerProfiles)
            .set({ identityVerified: true, trustTier: 'gold', updatedAt: new Date() })
            .where(eq(schema.workerProfiles.userId, verReq.userId));
        } else if (verReq.verificationType === 'skill' || verReq.verificationType === 'field') {
          await tx
            .update(schema.workerProfiles)
            .set({ skillVerified: true, updatedAt: new Date() })
            .where(eq(schema.workerProfiles.userId, verReq.userId));
        }
      }

      return row;
    });

    await createNotification({
      userId: verReq.userId,
      type: 'verification_reviewed',
      title: `Verification ${status === 'approved' ? 'Approved' : 'Update'}`,
      message: `Your ${verReq.verificationType} verification request has been ${status}.`,
      linkUrl: '/worker/badges',
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_verification_reviewed',
      entityType: 'verification_request',
      entityId: id,
      details: { status, type: verReq.verificationType },
    });

    return ok(res, updated, `Verification request ${status}.`);
  })
);

router.get(
  '/gigs',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select({
        gig: schema.gigs,
        categoryName: schema.categories.nameEn,
        clientName: schema.users.name,
      })
      .from(schema.gigs)
      .leftJoin(schema.categories, eq(schema.gigs.categoryId, schema.categories.id))
      .leftJoin(schema.users, eq(schema.gigs.clientId, schema.users.id))
      .orderBy(desc(schema.gigs.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.gig,
        categoryName: r.categoryName,
        clientName: r.clientName,
      }))
    );
  })
);

router.post(
  '/categories',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { slug, nameEn, nameBn, nameHi, description, projectMode } = req.body || {};
    if (!slug || !nameEn || !nameBn || !nameHi) {
      throw new AppError('slug, nameEn, nameBn, and nameHi are required.', 400, 'VALIDATION_ERROR');
    }
    const db = getDb();
    const [cat] = await db
      .insert(schema.categories)
      .values({ slug, nameEn, nameBn, nameHi, description: description || '', projectMode: projectMode || 'hybrid' })
      .returning();

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_category_created',
      entityType: 'category',
      entityId: cat.id,
    });

    return created(res, cat);
  })
);

router.get(
  '/payments',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.select().from(schema.payments).orderBy(desc(schema.payments.createdAt));
    return ok(res, rows);
  })
);

router.get(
  '/disputes',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select({
        dispute: schema.disputes,
        projectTitle: schema.projects.title,
        raisedByName: schema.users.name,
      })
      .from(schema.disputes)
      .innerJoin(schema.projects, eq(schema.disputes.projectId, schema.projects.id))
      .innerJoin(schema.users, eq(schema.disputes.raisedByUserId, schema.users.id))
      .orderBy(desc(schema.disputes.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.dispute,
        projectTitle: r.projectTitle,
        raisedByName: r.raisedByName,
      }))
    );
  })
);

router.patch(
  '/disputes/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const body = resolveDisputeSchema.parse(req.body);
    const db = getDb();

    const [existing] = await db.select().from(schema.disputes).where(eq(schema.disputes.id, id)).limit(1);
    if (!existing) throw new AppError('Dispute not found.', 404, 'NOT_FOUND');

    const [updated] = await db
      .update(schema.disputes)
      .set({
        status: body.status,
        resolutionNote: body.resolutionNote,
        resolvedByAdminId: req.user!.sub,
        resolvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.disputes.id, id))
      .returning();

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_dispute_resolved',
      entityType: 'dispute',
      entityId: id,
      details: { status: body.status },
    });

    return ok(res, updated, 'Dispute updated.');
  })
);

router.get(
  '/reviews',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select({
        review: schema.reviews,
        reviewerName: schema.users.name,
        projectTitle: schema.projects.title,
      })
      .from(schema.reviews)
      .innerJoin(schema.users, eq(schema.reviews.reviewerId, schema.users.id))
      .innerJoin(schema.projects, eq(schema.reviews.projectId, schema.projects.id))
      .orderBy(desc(schema.reviews.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.review,
        reviewerName: r.reviewerName,
        projectTitle: r.projectTitle,
      }))
    );
  })
);

router.patch(
  '/reviews/:id/moderate',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const isHidden = Boolean(req.body?.isHidden);
    const db = getDb();
    const [updated] = await db
      .update(schema.reviews)
      .set({ isHidden, isModerated: true, updatedAt: new Date() })
      .where(eq(schema.reviews.id, id))
      .returning();
    if (!updated) throw new AppError('Review not found.', 404, 'NOT_FOUND');

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_review_moderated',
      entityType: 'review',
      entityId: id,
      details: { isHidden },
    });
    return ok(res, updated);
  })
);

router.post(
  '/badges/award',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const workerId = Number(req.body?.workerId);
    const badgeId = Number(req.body?.badgeId);
    const awardedReason = typeof req.body?.awardedReason === 'string' ? req.body.awardedReason.trim() : '';
    if (!workerId || !badgeId || !awardedReason) {
      throw new AppError('workerId, badgeId, and awardedReason are required.', 400, 'VALIDATION_ERROR');
    }

    const db = getDb();
    const [award] = await db
      .insert(schema.badgeAwards)
      .values({
        workerId,
        badgeId,
        awardedReason,
        awardedByAdminId: req.user!.sub,
      })
      .returning();

    await createNotification({
      userId: workerId,
      type: 'badge_awarded',
      title: 'New Credibility Badge Earned!',
      message: awardedReason,
      linkUrl: '/worker/badges',
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_badge_awarded',
      entityType: 'badge_award',
      entityId: award.id,
      details: { workerId, badgeId },
    });

    return created(res, award);
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.auditLogs)
      .orderBy(desc(schema.auditLogs.createdAt))
      .limit(100);
    return ok(res, rows);
  })
);

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.select().from(schema.platformSettings);
    return ok(res, rows);
  })
);

router.patch(
  '/settings/:key',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const key = Array.isArray(req.params.key) ? req.params.key[0] : String(req.params.key);
    const { value } = req.body || {};
    if (value === undefined) throw new AppError('Setting value is required.', 400, 'VALIDATION_ERROR');

    const db = getDb();
    const [updated] = await db
      .update(schema.platformSettings)
      .set({ value, updatedAt: new Date() })
      .where(eq(schema.platformSettings.key, key))
      .returning();
    if (!updated) throw new AppError('Setting key not found.', 404, 'NOT_FOUND');

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'admin_setting_updated',
      entityType: 'platform_setting',
      entityId: key,
      details: { value },
    });

    return ok(res, updated);
  })
);

export default router;
