import { Router } from 'express';
import { eq, or, and, desc, inArray } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { uploadMediaMiddleware } from '../middleware/upload.js';
import { createReviewSchema, createDisputeSchema } from '../validators/schemas.js';
import { createNotification, logAudit } from '../utils/audit.js';

const router = Router();

// Reviews
router.post(
  '/reviews',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createReviewSchema.parse(req.body);
    const db = getDb();

    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, body.projectId))
      .limit(1);

    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');
    if (project.clientId !== req.user!.sub && project.workerId !== req.user!.sub) {
      throw new AppError('Only project participants can leave a review.', 403, 'FORBIDDEN');
    }

    const expectedReviewee =
      project.clientId === req.user!.sub ? project.workerId : project.clientId;
    if (body.revieweeId !== expectedReviewee) {
      throw new AppError('Invalid reviewee for this project.', 400, 'INVALID_REVIEWEE');
    }

    const [existing] = await db
      .select()
      .from(schema.reviews)
      .where(
        and(
          eq(schema.reviews.projectId, body.projectId),
          eq(schema.reviews.reviewerId, req.user!.sub)
        )
      )
      .limit(1);

    if (existing) {
      throw new AppError('You have already reviewed this project.', 409, 'DUPLICATE_REVIEW');
    }

    const inserted = await db.transaction(async (tx) => {
      const [rev] = await tx
        .insert(schema.reviews)
        .values({
          projectId: body.projectId,
          reviewerId: req.user!.sub,
          revieweeId: body.revieweeId,
          rating: body.rating,
          comment: body.comment,
        })
        .returning();

      const allReviews = await tx
        .select()
        .from(schema.reviews)
        .where(and(eq(schema.reviews.revieweeId, body.revieweeId), eq(schema.reviews.isHidden, false)));

      const avg =
        allReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, allReviews.length);

      await tx
        .update(schema.workerProfiles)
        .set({ avgRating: Number(avg.toFixed(2)), totalReviews: allReviews.length })
        .where(eq(schema.workerProfiles.userId, body.revieweeId));

      await tx
        .update(schema.clientProfiles)
        .set({ avgRating: Number(avg.toFixed(2)), totalReviews: allReviews.length })
        .where(eq(schema.clientProfiles.userId, body.revieweeId));

      return rev;
    });

    await createNotification({
      userId: body.revieweeId,
      type: 'review_received',
      title: 'New Verified Review Received',
      message: `${req.user!.name} rated your work ${body.rating}/5 stars.`,
      linkUrl: '/worker/reviews',
    });

    return created(res, inserted, 'Review submitted.');
  })
);

router.get(
  '/users/:id/reviews',
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) throw new AppError('Invalid ID', 400, 'INVALID_ID');

    const db = getDb();
    const rows = await db
      .select({
        review: schema.reviews,
        reviewerName: schema.users.name,
        reviewerRole: schema.users.role,
        projectTitle: schema.projects.title,
      })
      .from(schema.reviews)
      .innerJoin(schema.users, eq(schema.reviews.reviewerId, schema.users.id))
      .innerJoin(schema.projects, eq(schema.reviews.projectId, schema.projects.id))
      .where(and(eq(schema.reviews.revieweeId, userId), eq(schema.reviews.isHidden, false)))
      .orderBy(desc(schema.reviews.createdAt));

    return ok(
      res,
      rows.map((r) => ({
        ...r.review,
        reviewerName: r.reviewerName,
        reviewerRole: r.reviewerRole,
        projectTitle: r.projectTitle,
      }))
    );
  })
);

// Conversations & Messaging (strict participant privacy)
router.get(
  '/conversations',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const convs = await db
      .select()
      .from(schema.conversations)
      .where(
        or(
          eq(schema.conversations.participantOneId, userId),
          eq(schema.conversations.participantTwoId, userId)
        )
      )
      .orderBy(desc(schema.conversations.lastMessageAt));

    if (convs.length === 0) return ok(res, []);

    const otherIds = convs.map((c) =>
      c.participantOneId === userId ? c.participantTwoId : c.participantOneId
    );
    const otherUsers = await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        role: schema.users.role,
        avatarUrl: schema.users.avatarUrl,
      })
      .from(schema.users)
      .where(inArray(schema.users.id, otherIds));

    const userMap = Object.fromEntries(otherUsers.map((u) => [u.id, u]));

    return ok(
      res,
      convs.map((c) => {
        const peerId = c.participantOneId === userId ? c.participantTwoId : c.participantOneId;
        return {
          ...c,
          peer: userMap[peerId],
        };
      })
    );
  })
);

router.post(
  '/conversations',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const recipientId = Number(req.body?.recipientId);
    const gigId = req.body?.gigId ? Number(req.body.gigId) : null;
    if (!Number.isInteger(recipientId) || recipientId <= 0 || recipientId === req.user!.sub) {
      throw new AppError('Valid recipient ID is required.', 400, 'INVALID_RECIPIENT');
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(schema.conversations)
      .where(
        or(
          and(
            eq(schema.conversations.participantOneId, req.user!.sub),
            eq(schema.conversations.participantTwoId, recipientId)
          ),
          and(
            eq(schema.conversations.participantOneId, recipientId),
            eq(schema.conversations.participantTwoId, req.user!.sub)
          )
        )
      )
      .limit(1);

    if (existing) return ok(res, existing);

    const [createdConv] = await db
      .insert(schema.conversations)
      .values({
        participantOneId: req.user!.sub,
        participantTwoId: recipientId,
        gigId,
      })
      .returning();

    return created(res, createdConv);
  })
);

router.get(
  '/conversations/:id/messages',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const convId = Number(req.params.id);
    const db = getDb();

    const [conv] = await db
      .select()
      .from(schema.conversations)
      .where(eq(schema.conversations.id, convId))
      .limit(1);

    if (!conv) throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    if (conv.participantOneId !== req.user!.sub && conv.participantTwoId !== req.user!.sub) {
      throw new AppError('You do not belong to this conversation.', 403, 'FORBIDDEN');
    }

    const msgs = await db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.conversationId, convId))
      .orderBy(schema.messages.createdAt);

    return ok(res, msgs);
  })
);

router.post(
  '/conversations/:id/messages',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const convId = Number(req.params.id);
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content) throw new AppError('Message content cannot be empty.', 400, 'EMPTY_MESSAGE');

    const db = getDb();
    const [conv] = await db
      .select()
      .from(schema.conversations)
      .where(eq(schema.conversations.id, convId))
      .limit(1);

    if (!conv) throw new AppError('Conversation not found.', 404, 'NOT_FOUND');
    if (conv.participantOneId !== req.user!.sub && conv.participantTwoId !== req.user!.sub) {
      throw new AppError('You do not belong to this conversation.', 403, 'FORBIDDEN');
    }

    const [msg] = await db
      .insert(schema.messages)
      .values({
        conversationId: convId,
        senderId: req.user!.sub,
        content,
      })
      .returning();

    await db
      .update(schema.conversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(schema.conversations.id, convId));

    const recipientId =
      conv.participantOneId === req.user!.sub ? conv.participantTwoId : conv.participantOneId;

    await createNotification({
      userId: recipientId,
      type: 'new_message',
      title: `New message from ${req.user!.name}`,
      message: content.slice(0, 120),
      linkUrl: '/messages',
    });

    return created(res, msg);
  })
);

// Notifications
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.userId, req.user!.sub))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(50);
    return ok(res, rows);
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const [notif] = await db
      .select()
      .from(schema.notifications)
      .where(eq(schema.notifications.id, id))
      .limit(1);
    if (!notif || notif.userId !== req.user!.sub) {
      throw new AppError('Notification not found.', 404, 'NOT_FOUND');
    }
    const [updated] = await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.id, id))
      .returning();
    return ok(res, updated);
  })
);

router.post(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    await db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(eq(schema.notifications.userId, req.user!.sub));
    return ok(res, { markedAllRead: true });
  })
);

// Disputes
router.post(
  '/disputes',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createDisputeSchema.parse(req.body);
    const db = getDb();
    const [project] = await db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.id, body.projectId))
      .limit(1);

    if (!project) throw new AppError('Project not found.', 404, 'NOT_FOUND');
    if (project.clientId !== req.user!.sub && project.workerId !== req.user!.sub) {
      throw new AppError('Only project participants can raise a dispute.', 403, 'FORBIDDEN');
    }

    const [dispute] = await db
      .insert(schema.disputes)
      .values({
        projectId: body.projectId,
        milestoneId: body.milestoneId ?? null,
        raisedByUserId: req.user!.sub,
        reason: body.reason,
        evidenceUrl: body.evidenceUrl ?? null,
        status: 'open',
      })
      .returning();

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'dispute_raised',
      entityType: 'dispute',
      entityId: dispute.id,
      details: { projectId: body.projectId },
    });

    return created(res, dispute, 'Dispute opened for admin resolution.');
  })
);

// Secure file upload (portfolio images, proof of work, verification docs)
router.post(
  '/uploads',
  authenticate,
  uploadMediaMiddleware.single('file'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      throw new AppError('File is required.', 400, 'FILE_REQUIRED');
    }
    const assetType = typeof req.body?.assetType === 'string' ? req.body.assetType : 'portfolio_image';
    const db = getDb();
    const [asset] = await db
      .insert(schema.mediaAssets)
      .values({
        ownerUserId: req.user!.sub,
        assetType,
        mimeType: req.file.mimetype,
        fileName: req.file.originalname,
        sizeBytes: req.file.size,
        storageProvider: 'local',
        url: `/uploads/${req.file.filename}`,
      })
      .returning();

    return created(res, asset, 'File uploaded securely.');
  })
);

// Contact support form
router.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!name || !email || !message) {
      throw new AppError('Name, email, and message are required.', 400, 'VALIDATION_ERROR');
    }
    await logAudit({
      action: 'contact_inquiry_submitted',
      entityType: 'support',
      details: { name, email, messagePreview: message.slice(0, 120) },
      ipAddress: req.ip,
    });
    return created(res, { submitted: true }, 'Thank you! Your inquiry has been logged for our support team.');
  })
);

export default router;
