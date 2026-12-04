import { Router } from 'express';
import { eq, and, ilike, or, gte, lte, desc, count, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created, paginated } from '../utils/errors.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { createGigSchema, updateGigSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const categoryId = Number(req.query.categoryId) || 0;
    const projectType = typeof req.query.projectType === 'string' ? req.query.projectType.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const minBudget = Number(req.query.minBudget) || 0;
    const maxBudget = Number(req.query.maxBudget) || 0;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const clientId = Number(req.query.clientId) || 0;

    const conditions = [];
    if (status) {
      conditions.push(eq(schema.gigs.status, status));
    } else if (!clientId) {
      conditions.push(eq(schema.gigs.status, 'open'));
    }
    if (district) conditions.push(ilike(schema.gigs.district, `%${district}%`));
    if (categoryId > 0) conditions.push(eq(schema.gigs.categoryId, categoryId));
    if (projectType) conditions.push(eq(schema.gigs.projectType, projectType));
    if (minBudget > 0) conditions.push(gte(schema.gigs.budgetMaxInr, minBudget));
    if (maxBudget > 0) conditions.push(lte(schema.gigs.budgetMinInr, maxBudget));
    if (clientId > 0) conditions.push(eq(schema.gigs.clientId, clientId));

    if (search) {
      conditions.push(
        or(
          ilike(schema.gigs.title, `%${search}%`),
          ilike(schema.gigs.titleBn, `%${search}%`),
          ilike(schema.gigs.titleHi, `%${search}%`),
          ilike(schema.gigs.description, `%${search}%`),
          ilike(schema.gigs.descriptionBn, `%${search}%`),
          ilike(schema.gigs.district, `%${search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await db
      .select({ total: count() })
      .from(schema.gigs)
      .where(whereClause);

    const rows = await db
      .select({
        gig: schema.gigs,
        categoryNameEn: schema.categories.nameEn,
        categoryNameBn: schema.categories.nameBn,
        categoryNameHi: schema.categories.nameHi,
        clientName: schema.users.name,
        organizationName: schema.clientProfiles.organizationName,
        clientRating: schema.clientProfiles.avgRating,
        clientVerified: schema.clientProfiles.isVerifiedClient,
      })
      .from(schema.gigs)
      .leftJoin(schema.categories, eq(schema.gigs.categoryId, schema.categories.id))
      .leftJoin(schema.users, eq(schema.gigs.clientId, schema.users.id))
      .leftJoin(schema.clientProfiles, eq(schema.gigs.clientId, schema.clientProfiles.userId))
      .where(whereClause)
      .orderBy(desc(schema.gigs.isFeatured), desc(schema.gigs.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);

    const gigIds = rows.map((r) => r.gig.id);
    const skillRows = gigIds.length
      ? await db
          .select({
            gigId: schema.gigSkills.gigId,
            skillId: schema.skills.id,
            nameEn: schema.skills.nameEn,
            nameBn: schema.skills.nameBn,
            nameHi: schema.skills.nameHi,
          })
          .from(schema.gigSkills)
          .innerJoin(schema.skills, eq(schema.gigSkills.skillId, schema.skills.id))
          .where(inArray(schema.gigSkills.gigId, gigIds))
      : [];

    const skillFilter = typeof req.query.skill === 'string' ? req.query.skill.trim().toLowerCase() : '';

    let formatted = rows.map((r) => ({
      ...r.gig,
      category: {
        id: r.gig.categoryId,
        nameEn: r.categoryNameEn,
        nameBn: r.categoryNameBn,
        nameHi: r.categoryNameHi,
      },
      client: {
        id: r.gig.clientId,
        name: r.organizationName || r.clientName || 'Client',
        avgRating: r.clientRating ?? 0,
        isVerified: Boolean(r.clientVerified),
      },
      skills: skillRows.filter((s) => s.gigId === r.gig.id),
    }));

    if (skillFilter) {
      formatted = formatted.filter((g) =>
        g.skills.some((s) => s.nameEn.toLowerCase().includes(skillFilter))
      );
    }

    return paginated(res, formatted, { page, limit, total });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid gig ID.', 400, 'INVALID_ID');
    }

    const db = getDb();
    const [row] = await db
      .select({
        gig: schema.gigs,
        categoryNameEn: schema.categories.nameEn,
        categoryNameBn: schema.categories.nameBn,
        categoryNameHi: schema.categories.nameHi,
        clientName: schema.users.name,
        organizationName: schema.clientProfiles.organizationName,
        clientBio: schema.clientProfiles.bio,
        clientDistrict: schema.clientProfiles.district,
        clientRating: schema.clientProfiles.avgRating,
        clientVerified: schema.clientProfiles.isVerifiedClient,
      })
      .from(schema.gigs)
      .leftJoin(schema.categories, eq(schema.gigs.categoryId, schema.categories.id))
      .leftJoin(schema.users, eq(schema.gigs.clientId, schema.users.id))
      .leftJoin(schema.clientProfiles, eq(schema.gigs.clientId, schema.clientProfiles.userId))
      .where(eq(schema.gigs.id, id))
      .limit(1);

    if (!row) {
      throw new AppError('Gig not found.', 404, 'GIG_NOT_FOUND');
    }

    const skillsList = await db
      .select({
        id: schema.skills.id,
        nameEn: schema.skills.nameEn,
        nameBn: schema.skills.nameBn,
        nameHi: schema.skills.nameHi,
      })
      .from(schema.gigSkills)
      .innerJoin(schema.skills, eq(schema.gigSkills.skillId, schema.skills.id))
      .where(eq(schema.gigSkills.gigId, id));

    return ok(res, {
      ...row.gig,
      category: {
        id: row.gig.categoryId,
        nameEn: row.categoryNameEn,
        nameBn: row.categoryNameBn,
        nameHi: row.categoryNameHi,
      },
      client: {
        id: row.gig.clientId,
        name: row.organizationName || row.clientName || 'Client',
        bio: row.clientBio,
        district: row.clientDistrict,
        avgRating: row.clientRating ?? 0,
        isVerified: Boolean(row.clientVerified),
      },
      skills: skillsList,
    });
  })
);

router.post(
  '/',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createGigSchema.parse(req.body);
    if (body.budgetMaxInr < body.budgetMinInr) {
      throw new AppError('Maximum budget must be >= minimum budget.', 400, 'INVALID_BUDGET_RANGE');
    }

    const db = getDb();
    const deadlineDate = new Date(body.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      throw new AppError('Invalid deadline date.', 400, 'INVALID_DEADLINE');
    }

    const newGig = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(schema.gigs)
        .values({
          clientId: req.user!.sub,
          categoryId: body.categoryId,
          title: body.title,
          titleBn: body.titleBn ?? null,
          titleHi: body.titleHi ?? null,
          description: body.description,
          descriptionBn: body.descriptionBn ?? null,
          descriptionHi: body.descriptionHi ?? null,
          projectType: body.projectType,
          budgetMinInr: body.budgetMinInr,
          budgetMaxInr: body.budgetMaxInr,
          state: body.state,
          district: body.district,
          city: body.city ?? null,
          pincode: body.pincode ?? null,
          locationAddress: body.locationAddress ?? null,
          lat: body.lat ?? null,
          lng: body.lng ?? null,
          deadline: deadlineDate,
          milestoneTemplates: body.milestoneTemplates ?? [],
          status: 'open',
        })
        .returning();

      if (body.skillIds && body.skillIds.length > 0) {
        await tx.insert(schema.gigSkills).values(
          body.skillIds.map((skillId) => ({
            gigId: inserted.id,
            skillId,
          }))
        );
      }

      return inserted;
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'gig_created',
      entityType: 'gig',
      entityId: newGig.id,
      details: { title: newGig.title, projectType: newGig.projectType },
      ipAddress: req.ip,
    });

    return created(res, newGig, 'Project published successfully.');
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid gig ID.', 400, 'INVALID_ID');
    }

    const body = updateGigSchema.parse(req.body);
    const db = getDb();
    const [existing] = await db.select().from(schema.gigs).where(eq(schema.gigs.id, id)).limit(1);

    if (!existing) throw new AppError('Gig not found.', 404, 'GIG_NOT_FOUND');
    if (existing.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Only the gig owner or an admin can edit this gig.', 403, 'FORBIDDEN');
    }

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateFields.title = body.title;
    if (body.description !== undefined) updateFields.description = body.description;
    if (body.budgetMinInr !== undefined) updateFields.budgetMinInr = body.budgetMinInr;
    if (body.budgetMaxInr !== undefined) updateFields.budgetMaxInr = body.budgetMaxInr;
    if (body.status !== undefined) updateFields.status = body.status;
    if (body.district !== undefined) updateFields.district = body.district;
    if (body.state !== undefined) updateFields.state = body.state;
    if (body.deadline !== undefined) updateFields.deadline = new Date(body.deadline);

    const [updated] = await db
      .update(schema.gigs)
      .set(updateFields)
      .where(eq(schema.gigs.id, id))
      .returning();

    return ok(res, updated, 'Gig updated successfully.');
  })
);

router.delete(
  '/:id',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid gig ID.', 400, 'INVALID_ID');
    }

    const db = getDb();
    const [existing] = await db.select().from(schema.gigs).where(eq(schema.gigs.id, id)).limit(1);
    if (!existing) throw new AppError('Gig not found.', 404, 'GIG_NOT_FOUND');
    if (existing.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Not authorized to delete this gig.', 403, 'FORBIDDEN');
    }

    await db.delete(schema.gigs).where(eq(schema.gigs.id, id));
    await logAudit({
      actorUserId: req.user!.sub,
      action: 'gig_deleted',
      entityType: 'gig',
      entityId: id,
    });

    return ok(res, { deleted: true }, 'Gig deleted.');
  })
);

router.post(
  '/:id/report',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    await db
      .update(schema.gigs)
      .set({ isReported: true, updatedAt: new Date() })
      .where(eq(schema.gigs.id, id));
    await logAudit({
      actorUserId: req.user!.sub,
      action: 'gig_reported',
      entityType: 'gig',
      entityId: id,
      details: { reason: req.body?.reason || 'User report' },
    });
    return ok(res, { reported: true }, 'Gig flagged for admin review.');
  })
);

export default router;
