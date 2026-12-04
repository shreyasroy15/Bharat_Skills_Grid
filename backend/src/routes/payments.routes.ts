import { Router } from 'express';
import { eq, or, desc, sum } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import { authenticate, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { createPaymentSchema, verifyPaymentSchema } from '../validators/schemas.js';
import {
  createPaymentIntent,
  verifyAndProcessPayment,
  verifyWebhookSignature,
  isPaymentDemoMode,
} from '../services/payment.service.js';
import { logAudit } from '../utils/audit.js';

const router = Router();

router.post(
  '/payments/create',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = createPaymentSchema.parse(req.body);
    const result = await createPaymentIntent({
      projectId: body.projectId,
      milestoneId: body.milestoneId,
      clientId: req.user!.sub,
      amountInr: body.amountInr,
      idempotencyKey: body.idempotencyKey,
    });
    return created(res, result, 'Payment intent initialized.');
  })
);

router.post(
  '/payments/verify',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = verifyPaymentSchema.parse(req.body);
    const result = await verifyAndProcessPayment({
      paymentId: body.paymentId,
      clientId: req.user!.sub,
      providerOrderId: body.providerOrderId,
      providerPaymentId: body.providerPaymentId,
      providerSignature: body.providerSignature,
      action: body.action,
    });
    return ok(res, result, 'Payment verified and processed.');
  })
);

router.get(
  '/payments/history',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const paymentRows =
      req.user!.role === 'admin'
        ? await db.select().from(schema.payments).orderBy(desc(schema.payments.createdAt))
        : await db
            .select()
            .from(schema.payments)
            .where(or(eq(schema.payments.clientId, userId), eq(schema.payments.workerId, userId)))
            .orderBy(desc(schema.payments.createdAt));

    const txRows = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, userId))
      .orderBy(desc(schema.transactions.createdAt));

    return ok(res, {
      isDemoMode: isPaymentDemoMode(),
      demoDisclaimer: isPaymentDemoMode()
        ? 'DEMO MODE: Payment records are simulated locally for testing and do not represent licensed escrow or real bank transfers.'
        : undefined,
      payments: paymentRows,
      transactions: txRows,
    });
  })
);

router.post(
  '/payments/:id/refund',
  authenticate,
  requireRole('client', 'admin'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const db = getDb();

    const [payment] = await db.select().from(schema.payments).where(eq(schema.payments.id, id)).limit(1);
    if (!payment) throw new AppError('Payment not found.', 404, 'NOT_FOUND');

    if (payment.clientId !== req.user!.sub && req.user!.role !== 'admin') {
      throw new AppError('Forbidden.', 403, 'FORBIDDEN');
    }
    if (payment.status === 'refunded') {
      throw new AppError('Payment has already been refunded.', 400, 'ALREADY_REFUNDED');
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(schema.payments)
        .set({ status: 'refunded', updatedAt: new Date() })
        .where(eq(schema.payments.id, id))
        .returning();

      await tx.insert(schema.transactions).values({
        userId: payment.clientId,
        paymentId: payment.id,
        type: 'refund',
        amountInr: payment.amountInr,
        description: `${payment.isDemoMode ? '[DEMO MODE] ' : ''}Refund processed for payment #${payment.id}`,
        isDemoMode: payment.isDemoMode,
        status: 'completed',
      });
      return row;
    });

    await logAudit({
      actorUserId: req.user!.sub,
      action: 'payment_refunded',
      entityType: 'payment',
      entityId: id,
    });

    return ok(res, updated, 'Refund processed.');
  })
);

router.post(
  '/payments/webhooks/provider',
  asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;
    const rawBody =
      typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});

    if (!verifyWebhookSignature(rawBody, signature)) {
      throw new AppError('Invalid payment webhook signature.', 401, 'INVALID_WEBHOOK_SIGNATURE');
    }

    const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const db = getDb();

    const orderId = event?.payload?.payment?.entity?.order_id;
    const paymentEntityId = event?.payload?.payment?.entity?.id;
    const eventType = event?.event;

    if (orderId) {
      const [existing] = await db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.providerOrderId, orderId))
        .limit(1);

      if (existing) {
        const nextStatus =
          eventType === 'payment.captured'
            ? 'paid'
            : eventType === 'payment.failed'
              ? 'failed'
              : eventType === 'refund.processed'
                ? 'refunded'
                : existing.status;

        await db
          .update(schema.payments)
          .set({
            status: nextStatus,
            providerPaymentId: paymentEntityId || existing.providerPaymentId,
            updatedAt: new Date(),
          })
          .where(eq(schema.payments.id, existing.id));
      }
    }

    return ok(res, { received: true, eventType: eventType || 'acknowledged' });
  })
);

// Worker wallet & earnings summary
router.get(
  '/wallet',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const [
      [{ totalEarned }],
      payoutRows,
      txRows,
      heldRows,
    ] = await Promise.all([
      db
        .select({ totalEarned: sum(schema.payouts.amountInr) })
        .from(schema.payouts)
        .where(eq(schema.payouts.workerId, userId)),
      db
        .select()
        .from(schema.payouts)
        .where(eq(schema.payouts.workerId, userId))
        .orderBy(desc(schema.payouts.createdAt)),
      db
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.userId, userId))
        .orderBy(desc(schema.transactions.createdAt)),
      db
        .select({ totalHeld: sum(schema.payments.netWorkerAmountInr) })
        .from(schema.payments)
        .where(eq(schema.payments.workerId, userId)),
    ]);

    return ok(res, {
      isDemoMode: isPaymentDemoMode(),
      totalEarnedInr: Number(totalEarned || 0),
      totalContractedInr: Number(heldRows[0]?.totalHeld || 0),
      payouts: payoutRows,
      transactions: txRows,
    });
  })
);

export default router;
