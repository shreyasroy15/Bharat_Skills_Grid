import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { createNotification, logAudit } from '../utils/audit.js';

export function isPaymentDemoMode(): boolean {
  return !(env.razorpayKeyId && env.razorpayKeySecret);
}

export async function createPaymentIntent(params: {
  projectId: number;
  milestoneId?: number;
  clientId: number;
  amountInr: number;
  idempotencyKey: string;
}) {
  const db = getDb();

  // Enforce idempotency
  const [existing] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.idempotencyKey, params.idempotencyKey))
    .limit(1);

  if (existing) {
    return {
      payment: existing,
      idempotentReplay: true,
      demoModeNotice: existing.isDemoMode
        ? 'DEMO MODE: Simulated payment intent — not a real monetary charge or licensed escrow.'
        : undefined,
    };
  }

  const [project] = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.id, params.projectId))
    .limit(1);

  if (!project) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (project.clientId !== params.clientId) {
    throw new AppError('Only the project client can initiate payments.', 403, 'FORBIDDEN');
  }

  const demoMode = isPaymentDemoMode();
  const feePercent = 5;
  const platformFeeInr = Math.round((params.amountInr * feePercent) / 100);
  const netWorkerAmountInr = Math.max(0, params.amountInr - platformFeeInr);
  const providerOrderId = demoMode
    ? `demo_order_${crypto.randomBytes(6).toString('hex')}`
    : `rzp_order_${crypto.randomBytes(6).toString('hex')}`;

  const [payment] = await db
    .insert(schema.payments)
    .values({
      projectId: project.id,
      milestoneId: params.milestoneId ?? null,
      clientId: project.clientId,
      workerId: project.workerId,
      amountInr: params.amountInr,
      platformFeeInr,
      netWorkerAmountInr,
      provider: demoMode ? 'demo_gateway' : 'razorpay',
      isDemoMode: demoMode,
      providerOrderId,
      idempotencyKey: params.idempotencyKey,
      status: 'initiated',
      metadata: {
        modeLabel: demoMode
          ? 'DEMO MODE — Simulated payment gateway (no real funds moved)'
          : 'Razorpay Gateway Adapter',
      },
    })
    .returning();

  await logAudit({
    actorUserId: params.clientId,
    action: 'payment_intent_created',
    entityType: 'payment',
    entityId: payment.id,
    details: { amountInr: params.amountInr, isDemoMode: demoMode },
  });

  return {
    payment,
    idempotentReplay: false,
    razorpayKeyId: demoMode ? 'rzp_demo_mode' : env.razorpayKeyId,
    demoModeNotice: demoMode
      ? 'DEMO MODE: Simulated payment intent — not a real monetary charge or licensed escrow.'
      : undefined,
  };
}

export async function verifyAndProcessPayment(params: {
  paymentId: number;
  clientId: number;
  providerOrderId: string;
  providerPaymentId: string;
  providerSignature?: string;
  action: 'hold' | 'release';
}) {
  const db = getDb();

  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.id, params.paymentId))
    .limit(1);

  if (!payment) {
    throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }
  if (payment.clientId !== params.clientId) {
    throw new AppError('Only the payer client can verify this payment.', 403, 'FORBIDDEN');
  }

  if (!payment.isDemoMode && env.razorpayKeySecret) {
    const expected = crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(`${params.providerOrderId}|${params.providerPaymentId}`)
      .digest('hex');
    if (params.providerSignature !== expected) {
      throw new AppError('Payment signature verification failed.', 400, 'INVALID_SIGNATURE');
    }
  }

  if (payment.status === 'released') {
    return { payment, alreadyProcessed: true };
  }

  const nextStatus = params.action === 'hold' ? 'held_by_provider' : 'released';

  const result = await db.transaction(async (tx) => {
    const [updatedPayment] = await tx
      .update(schema.payments)
      .set({
        providerOrderId: params.providerOrderId,
        providerPaymentId: params.providerPaymentId,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(schema.payments.id, payment.id))
      .returning();

    if (nextStatus === 'released') {
      const [payout] = await tx
        .insert(schema.payouts)
        .values({
          workerId: payment.workerId,
          paymentId: payment.id,
          amountInr: payment.netWorkerAmountInr,
          method: payment.isDemoMode ? 'demo_upi' : 'upi',
          destinationMasked: payment.isDemoMode ? 'worker***@demo (Demo)' : 'verified_upi',
          isDemoMode: payment.isDemoMode,
          status: 'completed',
          referenceId: `payout_${crypto.randomBytes(5).toString('hex')}`,
        })
        .returning();

      await tx.insert(schema.transactions).values([
        {
          userId: payment.clientId,
          paymentId: payment.id,
          type: 'debit',
          amountInr: payment.amountInr,
          description: `${payment.isDemoMode ? '[DEMO MODE] ' : ''}Payment released for project #${payment.projectId}`,
          isDemoMode: payment.isDemoMode,
          status: 'completed',
        },
        {
          userId: payment.workerId,
          paymentId: payment.id,
          payoutId: payout.id,
          type: 'credit',
          amountInr: payment.netWorkerAmountInr,
          description: `${payment.isDemoMode ? '[DEMO MODE] ' : ''}Worker payout credited (₹${payment.platformFeeInr} fee)`,
          isDemoMode: payment.isDemoMode,
          status: 'completed',
        },
      ]);

      if (payment.milestoneId) {
        await tx
          .update(schema.milestones)
          .set({ status: 'approved', approvedAt: new Date(), updatedAt: new Date() })
          .where(eq(schema.milestones.id, payment.milestoneId));
      }

      const [clientProfile] = await tx
        .select()
        .from(schema.clientProfiles)
        .where(eq(schema.clientProfiles.userId, payment.clientId))
        .limit(1);

      if (clientProfile) {
        await tx
          .update(schema.clientProfiles)
          .set({
            totalSpentInr: clientProfile.totalSpentInr + payment.amountInr,
            updatedAt: new Date(),
          })
          .where(eq(schema.clientProfiles.id, clientProfile.id));
      }
    } else {
      await tx.insert(schema.transactions).values({
        userId: payment.clientId,
        paymentId: payment.id,
        type: 'hold',
        amountInr: payment.amountInr,
        description: `${payment.isDemoMode ? '[DEMO MODE] ' : ''}Authorized funds held by payment provider for project #${payment.projectId}`,
        isDemoMode: payment.isDemoMode,
        status: 'completed',
      });
    }

    return updatedPayment;
  });

  await createNotification({
    userId: payment.workerId,
    type: 'payment_update',
    title: nextStatus === 'released' ? 'Milestone Payment Released' : 'Payment Held by Provider',
    message: `${payment.isDemoMode ? '[Demo Mode] ' : ''}₹${payment.netWorkerAmountInr} ${
      nextStatus === 'released' ? 'credited for' : 'authorized for'
    } project #${payment.projectId}.`,
    linkUrl: '/worker/wallet',
  });

  return { payment: result, alreadyProcessed: false };
}

export function verifyWebhookSignature(rawBody: string, signatureHeader?: string): boolean {
  if (!signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}
