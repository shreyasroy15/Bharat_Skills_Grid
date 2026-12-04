import { Router } from 'express';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { createBidSchema, updateBidStatusSchema } from '../validators/schemas.js';
import { createNotification, logAudit } from '../utils/audit.js';

const router = Router();

// Submit bid on a gig (Worker only)
router.post(
  '/gigs/:id/bids',
  authenticate,
  requireRole('worker'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const gigId = Number(req.params.id);
    if (!Number.isInteger(gigId) || gigId <= 0) {
      throw new AppError('Invalid gig ID.', 400, 'INVALID_ID');
    }

    const body = createBidSchema.parse(req.body);
    const db = getDb();

    const [gig] = await db.select().from(schema.gigs).where(eq(schema.gigs.id, gigId)).limit(1);
    if (!gig) throw new AppError('Gig not found.', 404, 'GIG_NOT_FOUND');
    if (gig.status !== 'open') {
      throw new AppError('This gig is no longer accepting applications.', 400, 'GIG_CLOSED');
    }

    const [existingBid] = await db
      .select()
      .from(schema.bids)
      .where(and(eq(schema.bids.gigId, gigId), eq(schema.bids.workerId, req.user!.sub)))
      .limit(1);

    if (existingBid && existingBid.status !== 'withdrawn') {
      throw new AppError('You have already submitted a proposal for this gig.', 409, 'DUPLICATE_BID');
    }

    const nowIso = new Date().toISOString();
    const newBid = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(schema.bids)
        .values({
          gigId,
          workerId: req.user!.sub,
          proposedBudgetInr: body.proposedBudgetInr,
          deliveryDays: body.deliveryDays,
          proposalText: body.proposalText,
          originalTranscript: body.originalTranscript ?? null,
          translatedProposal: body.translatedProposal ?? null,
          inputLanguage: body.inputLanguage,
          isVoiceBid: body.isVoiceBid,
          audioAssetId: body.audioAssetId ?? null,
          status: 'pending',
          statusHistory: [
            {
              status: 'pending',
              timestamp: nowIso,
              note: body.isVoiceBid ? 'Voice-to-Bid proposal submitted' : 'Text proposal submitted',
            },
          ],
        })
        .returning();

      await tx
        .update(schema.gigs)
        .set({ applicantsCount: gig.applicantsCount + 1, updatedAt: new Date() })
        .where(eq(schema.gigs.id, gigId));

      return inserted;
    });

    await createNotification({
      userId: gig.clientId,
      type: 'bid_submitted',
      title: `New ${body.isVoiceBid ? 'Voice ' : ''}Proposal Received`,
      message: `${req.user!.name} proposed ₹${body.proposedBudgetInr} for "${gig.title}".`,
      linkUrl: '/client/applications',
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'bid_submitted',
      entityType: 'bid',
      entityId: newBid.id,
      details: { gigId, isVoiceBid: body.isVoiceBid, amountInr: body.proposedBudgetInr },
    });

    return created(res, newBid, 'Proposal submitted successfully.');
  })
);

// List bids for a specific gig (Client owner or Admin)
router.get(
  '/gigs/:id/bids',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const gigId = Number(req.params.id);
    if (!Number.isInteger(gigId) || gigId <= 0) {
      throw new AppError('Invalid gig ID.', 400, 'INVALID_ID');
    }

    const db = getDb();
    const [gig] = await db.select().from(schema.gigs).where(eq(schema.gigs.id, gigId)).limit(1);
    if (!gig) throw new AppError('Gig not found.', 404, 'GIG_NOT_FOUND');

    if (gig.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Only the gig owner or admin can view applications.', 403, 'FORBIDDEN');
    }

    const rows = await db
      .select({
        bid: schema.bids,
        workerName: schema.users.name,
        workerAvatar: schema.users.avatarUrl,
        workerDistrict: schema.workerProfiles.district,
        workerHeadline: schema.workerProfiles.headline,
        workerRating: schema.workerProfiles.avgRating,
        workerTrustTier: schema.workerProfiles.trustTier,
        identityVerified: schema.workerProfiles.identityVerified,
        audioUrl: schema.mediaAssets.url,
      })
      .from(schema.bids)
      .innerJoin(schema.users, eq(schema.bids.workerId, schema.users.id))
      .leftJoin(schema.workerProfiles, eq(schema.bids.workerId, schema.workerProfiles.userId))
      .leftJoin(schema.mediaAssets, eq(schema.bids.audioAssetId, schema.mediaAssets.id))
      .where(eq(schema.bids.gigId, gigId))
      .orderBy(desc(schema.bids.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.bid,
        audioUrl: r.audioUrl,
        worker: {
          id: r.bid.workerId,
          name: r.workerName,
          avatarUrl: r.workerAvatar,
          district: r.workerDistrict,
          headline: r.workerHeadline,
          avgRating: r.workerRating ?? 0,
          trustTier: r.workerTrustTier ?? 'silver',
          identityVerified: Boolean(r.identityVerified),
        },
      }))
    );
  })
);

// List all bids received across all gigs owned by current Client
router.get(
  '/bids/received',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const clientGigs = await db
      .select()
      .from(schema.gigs)
      .where(eq(schema.gigs.clientId, req.user!.sub));

    if (clientGigs.length === 0) return ok(res, []);

    const gigIds = clientGigs.map((g) => g.id);
    const gigMap = Object.fromEntries(clientGigs.map((g) => [g.id, g]));

    const rows = await db
      .select({
        bid: schema.bids,
        workerName: schema.users.name,
        workerDistrict: schema.workerProfiles.district,
        workerHeadline: schema.workerProfiles.headline,
        workerRating: schema.workerProfiles.avgRating,
        workerTrustTier: schema.workerProfiles.trustTier,
        audioUrl: schema.mediaAssets.url,
      })
      .from(schema.bids)
      .innerJoin(schema.users, eq(schema.bids.workerId, schema.users.id))
      .leftJoin(schema.workerProfiles, eq(schema.bids.workerId, schema.workerProfiles.userId))
      .leftJoin(schema.mediaAssets, eq(schema.bids.audioAssetId, schema.mediaAssets.id))
      .where(inArray(schema.bids.gigId, gigIds))
      .orderBy(desc(schema.bids.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.bid,
        audioUrl: r.audioUrl,
        gigTitle: gigMap[r.bid.gigId]?.title,
        gigDistrict: gigMap[r.bid.gigId]?.district,
        worker: {
          id: r.bid.workerId,
          name: r.workerName,
          district: r.workerDistrict,
          headline: r.workerHeadline,
          avgRating: r.workerRating ?? 0,
          trustTier: r.workerTrustTier ?? 'silver',
        },
      }))
    );
  })
);

// Worker's own bids
router.get(
  '/bids/me',
  authenticate,
  requireRole('worker'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = await db
      .select({
        bid: schema.bids,
        gigTitle: schema.gigs.title,
        gigDistrict: schema.gigs.district,
        gigStatus: schema.gigs.status,
        gigBudgetMin: schema.gigs.budgetMinInr,
        gigBudgetMax: schema.gigs.budgetMaxInr,
        clientName: schema.users.name,
        organizationName: schema.clientProfiles.organizationName,
      })
      .from(schema.bids)
      .innerJoin(schema.gigs, eq(schema.bids.gigId, schema.gigs.id))
      .innerJoin(schema.users, eq(schema.gigs.clientId, schema.users.id))
      .leftJoin(schema.clientProfiles, eq(schema.gigs.clientId, schema.clientProfiles.userId))
      .where(eq(schema.bids.workerId, req.user!.sub))
      .orderBy(desc(schema.bids.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.bid,
        gig: {
          id: r.bid.gigId,
          title: r.gigTitle,
          district: r.gigDistrict,
          status: r.gigStatus,
          budgetMinInr: r.gigBudgetMin,
          budgetMaxInr: r.gigBudgetMax,
        },
        clientName: r.organizationName || r.clientName,
      }))
    );
  })
);

// Update bid status (Client owner or Admin only)
router.patch(
  '/bids/:id/status',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const bidId = Number(req.params.id);
    if (!Number.isInteger(bidId) || bidId <= 0) {
      throw new AppError('Invalid bid ID.', 400, 'INVALID_ID');
    }

    const body = updateBidStatusSchema.parse(req.body);
    const db = getDb();

    const [bid] = await db.select().from(schema.bids).where(eq(schema.bids.id, bidId)).limit(1);
    if (!bid) throw new AppError('Bid not found.', 404, 'BID_NOT_FOUND');

    const [gig] = await db.select().from(schema.gigs).where(eq(schema.gigs.id, bid.gigId)).limit(1);
    if (!gig) throw new AppError('Parent gig not found.', 404, 'GIG_NOT_FOUND');

    if (gig.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Only the gig owner or an admin can update bid status.', 403, 'FORBIDDEN');
    }

    if (bid.status === 'withdrawn') {
      throw new AppError('Cannot update a withdrawn bid.', 400, 'BID_WITHDRAWN');
    }

    const updatedHistory = [
      ...(Array.isArray(bid.statusHistory) ? bid.statusHistory : []),
      {
        status: body.status,
        timestamp: new Date().toISOString(),
        note: body.note || `Status changed to ${body.status}`,
      },
    ];

    const result = await db.transaction(async (tx) => {
      const [updatedBid] = await tx
        .update(schema.bids)
        .set({
          status: body.status,
          statusHistory: updatedHistory,
          updatedAt: new Date(),
        })
        .where(eq(schema.bids.id, bidId))
        .returning();

      let createdProject = null;

      if (body.status === 'accepted') {
        await tx
          .update(schema.gigs)
          .set({ status: 'in_progress', updatedAt: new Date() })
          .where(eq(schema.gigs.id, gig.id));

        const [existingProject] = await tx
          .select()
          .from(schema.projects)
          .where(eq(schema.projects.bidId, bid.id))
          .limit(1);

        if (!existingProject) {
          const [proj] = await tx
            .insert(schema.projects)
            .values({
              gigId: gig.id,
              bidId: bid.id,
              clientId: gig.clientId,
              workerId: bid.workerId,
              title: gig.title,
              agreedBudgetInr: bid.proposedBudgetInr,
              status: 'active',
            })
            .returning();

          createdProject = proj;

          const templates = Array.isArray(gig.milestoneTemplates) && gig.milestoneTemplates.length > 0
            ? gig.milestoneTemplates
            : [
                {
                  title: 'Final Deliverable Submission',
                  deliverables: gig.description.slice(0, 200),
                  amountInr: bid.proposedBudgetInr,
                },
              ];

          await tx.insert(schema.milestones).values(
            templates.map((m) => ({
              projectId: proj.id,
              title: m.title,
              deliverables: m.deliverables,
              amountInr: m.amountInr,
              dueDate: m.dueDate ? new Date(m.dueDate) : gig.deadline,
              status: 'pending',
            }))
          );
        }
      }

      return { updatedBid, createdProject };
    });

    const notifMap: Record<string, { type: string; title: string }> = {
      accepted: { type: 'bid_accepted', title: 'Congratulations! Your Bid was Accepted' },
      rejected: { type: 'bid_rejected', title: 'Bid Status Updated' },
      in_progress: { type: 'bid_in_progress', title: 'Your Proposal is Under Review' },
      completed: { type: 'project_completed', title: 'Gig Marked Completed' },
    };

    const meta = notifMap[body.status] ?? { type: 'bid_update', title: 'Bid Status Updated' };
    await createNotification({
      userId: bid.workerId,
      type: meta.type,
      title: meta.title,
      message: `Your proposal for "${gig.title}" is now ${body.status}.`,
      linkUrl: body.status === 'accepted' ? '/worker/projects' : '/worker/bids',
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'bid_status_updated',
      entityType: 'bid',
      entityId: bidId,
      details: { newStatus: body.status },
    });

    return ok(res, result, `Bid updated to ${body.status}.`);
  })
);

// Worker withdraws their own bid
router.post(
  '/bids/:id/withdraw',
  authenticate,
  requireRole('worker'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const bidId = Number(req.params.id);
    if (!Number.isInteger(bidId) || bidId <= 0) {
      throw new AppError('Invalid bid ID.', 400, 'INVALID_ID');
    }

    const db = getDb();
    const [bid] = await db.select().from(schema.bids).where(eq(schema.bids.id, bidId)).limit(1);
    if (!bid) throw new AppError('Bid not found.', 404, 'BID_NOT_FOUND');

    if (bid.workerId !== req.user!.sub) {
      throw new AppError('You can only withdraw your own bids.', 403, 'FORBIDDEN');
    }

    if (bid.status === 'accepted' || bid.status === 'completed') {
      throw new AppError('Accepted or completed bids cannot be withdrawn.', 400, 'CANNOT_WITHDRAW');
    }

    const updatedHistory = [
      ...(Array.isArray(bid.statusHistory) ? bid.statusHistory : []),
      { status: 'withdrawn', timestamp: new Date().toISOString(), note: 'Withdrawn by worker' },
    ];

    const [updated] = await db
      .update(schema.bids)
      .set({ status: 'withdrawn', statusHistory: updatedHistory, updatedAt: new Date() })
      .where(eq(schema.bids.id, bidId))
      .returning();

    return ok(res, updated, 'Bid withdrawn successfully.');
  })
);

export default router;
