import { Router } from 'express';
import { eq, or, desc, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { createMilestoneSchema, submitMilestoneSchema } from '../validators/schemas.js';
import { createNotification, logAudit } from '../utils/audit.js';

const router = Router();

router.get(
  '/projects/me',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const projectRows =
      req.user!.role === 'admin'
        ? await db.select().from(schema.projects).orderBy(desc(schema.projects.createdAt))
        : await db
            .select()
            .from(schema.projects)
            .where(or(eq(schema.projects.clientId, userId), eq(schema.projects.workerId, userId)))
            .orderBy(desc(schema.projects.createdAt));

    if (projectRows.length === 0) return ok(res, []);

    const projectIds = projectRows.map((p) => p.id);
    const userIds = Array.from(
      new Set(projectRows.flatMap((p) => [p.clientId, p.workerId]))
    );

    const [milestoneRows, userRows] = await Promise.all([
      db.select().from(schema.milestones).where(inArray(schema.milestones.projectId, projectIds)),
      db
        .select({ id: schema.users.id, name: schema.users.name, email: schema.users.email })
        .from(schema.users)
        .where(inArray(schema.users.id, userIds)),
    ]);

    const userMap = Object.fromEntries(userRows.map((u) => [u.id, u]));

    return ok(
      res,
      projectRows.map((p) => ({
        ...p,
        client: userMap[p.clientId],
        worker: userMap[p.workerId],
        milestones: milestoneRows.filter((m) => m.projectId === p.id),
      }))
    );
  })
);

router.get(
  '/projects/:id',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('Invalid project ID.', 400, 'INVALID_ID');

    const db = getDb();
    const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');

    if (
      req.user!.role !== 'admin' &&
      project.clientId !== req.user!.sub &&
      project.workerId !== req.user!.sub
    ) {
      throw new AppError('Not authorized to access this project.', 403, 'FORBIDDEN');
    }

    const [milestoneRows, clientUser, workerUser, paymentRows] = await Promise.all([
      db.select().from(schema.milestones).where(eq(schema.milestones.projectId, id)),
      db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(eq(schema.users.id, project.clientId)),
      db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(eq(schema.users.id, project.workerId)),
      db.select().from(schema.payments).where(eq(schema.payments.projectId, id)),
    ]);

    return ok(res, {
      ...project,
      client: clientUser[0],
      worker: workerUser[0],
      milestones: milestoneRows,
      payments: paymentRows,
    });
  })
);

// Client adds a milestone to a project
router.post(
  '/projects/:id/milestones',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const projectId = Number(req.params.id);
    const body = createMilestoneSchema.parse(req.body);
    const db = getDb();

    const [project] = await db.select().from(schema.projects).where(eq(schema.projects.id, projectId)).limit(1);
    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');
    if (project.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Only the project client can add milestones.', 403, 'FORBIDDEN');
    }

    const [milestone] = await db
      .insert(schema.milestones)
      .values({
        projectId,
        title: body.title,
        deliverables: body.deliverables,
        amountInr: body.amountInr,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        status: 'pending',
      })
      .returning();

    await createNotification({
      userId: project.workerId,
      type: 'milestone_created',
      title: 'New Project Milestone Added',
      message: `Client added milestone "${body.title}" (₹${body.amountInr}).`,
      linkUrl: '/worker/projects',
    });

    return created(res, milestone, 'Milestone created.');
  })
);

// Worker submits proof of work for a milestone
router.post(
  '/milestones/:id/submit',
  authenticate,
  requireRole('worker'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const milestoneId = Number(req.params.id);
    const body = submitMilestoneSchema.parse(req.body);
    const db = getDb();

    const [milestone] = await db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.id, milestoneId))
      .limit(1);
    if (!milestone) throw new AppError('Milestone not found.', 404, 'NOT_FOUND');

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, milestone.projectId))
      .limit(1);
    if (!project || project.workerId !== req.user!.sub) {
      throw new AppError('Only the assigned worker can submit proof of work.', 403, 'FORBIDDEN');
    }

    const [updated] = await db
      .update(schema.milestones)
      .set({
        status: 'submitted',
        proofOfWorkNote: body.proofOfWorkNote,
        proofOfWorkUrl: body.proofOfWorkUrl ?? null,
        submittedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.milestones.id, milestoneId))
      .returning();

    await createNotification({
      userId: project.clientId,
      type: 'milestone_submitted',
      title: 'Proof of Work Submitted',
      message: `Worker submitted proof of work for "${milestone.title}".`,
      linkUrl: `/client/projects/${project.id}`,
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'milestone_submitted',
      entityType: 'milestone',
      entityId: milestoneId,
    });

    return ok(res, updated, 'Proof of work submitted for client review.');
  })
);

// Client approves milestone & completes project if all milestones approved
router.post(
  '/milestones/:id/approve',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const milestoneId = Number(req.params.id);
    const db = getDb();

    const [milestone] = await db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.id, milestoneId))
      .limit(1);
    if (!milestone) throw new AppError('Milestone not found.', 404, 'NOT_FOUND');

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, milestone.projectId))
      .limit(1);
    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');
    if (project.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Only the project client can approve milestones.', 403, 'FORBIDDEN');
    }

    const updatedResult = await db.transaction(async (tx) => {
      const [updatedMilestone] = await tx
        .update(schema.milestones)
        .set({ status: 'approved', approvedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.milestones.id, milestoneId))
        .returning();

      const allMilestones = await tx
        .select()
        .from(schema.milestones)
        .where(eq(schema.milestones.projectId, project.id));

      const allApproved = allMilestones.every((m) => m.status === 'approved');
      if (allApproved && project.status !== 'completed') {
        await tx
          .update(schema.projects)
          .set({ status: 'completed', completedAt: new Date(), updatedAt: new Date() })
          .where(eq(schema.projects.id, project.id));

        await tx
          .update(schema.gigs)
          .set({ status: 'completed', updatedAt: new Date() })
          .where(eq(schema.gigs.id, project.gigId));

        await tx
          .update(schema.bids)
          .set({ status: 'completed', updatedAt: new Date() })
          .where(eq(schema.bids.id, project.bidId));

        const [wp] = await tx
          .select()
          .from(schema.workerProfiles)
          .where(eq(schema.workerProfiles.userId, project.workerId))
          .limit(1);
        if (wp) {
          await tx
            .update(schema.workerProfiles)
            .set({
              completedProjectsCount: wp.completedProjectsCount + 1,
              updatedAt: new Date(),
            })
            .where(eq(schema.workerProfiles.id, wp.id));
        }
      }

      return { updatedMilestone, projectCompleted: allApproved };
    });

    await createNotification({
      userId: project.workerId,
      type: updatedResult.projectCompleted ? 'project_completed' : 'milestone_approved',
      title: updatedResult.projectCompleted ? 'Project Completed & Approved!' : 'Milestone Approved',
      message: `Client approved "${milestone.title}" for project "${project.title}".`,
      linkUrl: '/worker/projects',
    });

    return ok(res, updatedResult, 'Milestone approved.');
  })
);

router.post(
  '/milestones/:id/request-revision',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const milestoneId = Number(req.params.id);
    const db = getDb();

    const [milestone] = await db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.id, milestoneId))
      .limit(1);
    if (!milestone) throw new AppError('Milestone not found.', 404, 'NOT_FOUND');

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, milestone.projectId))
      .limit(1);
    if (!project || (project.clientId !== req.user!.sub && req.user!.role !== 'admin')) {
      throw new AppError('Forbidden.', 403, 'FORBIDDEN');
    }

    const [updated] = await db
      .update(schema.milestones)
      .set({ status: 'revision_requested', updatedAt: new Date() })
      .where(eq(schema.milestones.id, milestoneId))
      .returning();

    await createNotification({
      userId: project.workerId,
      type: 'milestone_revision',
      title: 'Revision Requested on Milestone',
      message: `Client requested a revision on "${milestone.title}".`,
      linkUrl: '/worker/projects',
    });

    return ok(res, updated, 'Revision requested.');
  })
);

export default router;
