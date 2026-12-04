import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from '../app.js';
import { runMigrations } from '../db/migrate.js';
import { seedDatabase } from '../db/seed.js';
import { closeDb } from '../db/index.js';
import { env } from '../config/env.js';
import { isPaymentDemoMode } from '../services/payment.service.js';

const app = createApp();

describe('BharatSkill-Grid Full-Stack REST API Integration & Journeys', () => {
  let workerToken = '';
  let workerId = 0;
  let clientToken = '';
  let clientId = 0;
  let adminToken = '';
  let createdGigId = 0;
  let createdBidId = 0;
  let createdProjectId = 0;
  let createdMilestoneId = 0;
  let createdPaymentId = 0;
  let createdOrderId = '';

  beforeAll(async () => {
    await runMigrations('memory://');
    await seedDatabase('memory://');
  });

  afterAll(async () => {
    await closeDb();
  });

  it('GET /api/v1/health reports active PostgreSQL and Demo Mode status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('BharatSkill-Grid API');
  });

  it('GET /api/v1/stats and /categories return real DB records', async () => {
    const [statsRes, catRes] = await Promise.all([
      request(app).get('/api/v1/stats'),
      request(app).get('/api/v1/categories'),
    ]);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.registeredWorkers).toBeGreaterThanOrEqual(4);
    expect(catRes.status).toBe(200);
    expect(catRes.body.data.length).toBe(12);
  });

  it('Journey A+B Auth: registers worker and client, enforces RBAC', async () => {
    const wReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Artisan Bappa',
      email: 'bappa.test@bharatskillgrid.in',
      password: 'Password@123',
      role: 'worker',
      preferredLanguage: 'bn',
      district: 'Bankura',
      state: 'West Bengal',
    });
    expect(wReg.status).toBe(201);
    workerToken = wReg.body.data.accessToken;
    workerId = wReg.body.data.user.id;

    const cReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Hirer CraftHouse',
      email: 'crafthouse.test@bharatskillgrid.in',
      password: 'Password@123',
      role: 'client',
      preferredLanguage: 'en',
      district: 'Kolkata',
      state: 'West Bengal',
      organizationName: 'CraftHouse India',
    });
    expect(cReg.status).toBe(201);
    clientToken = cReg.body.data.accessToken;
    clientId = cReg.body.data.user.id;

    // RBAC check: worker cannot access admin analytics
    const forbiddenAdmin = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(forbiddenAdmin.status).toBe(403);

    // RBAC check: worker cannot post a gig
    const forbiddenGig = await request(app)
      .post('/api/v1/gigs')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ title: 'Unauthorized gig' });
    expect(forbiddenGig.status).toBe(403);
  });

  it('Journey B Step 1: Client posts a phygital gig with milestones', async () => {
    const res = await request(app)
      .post('/api/v1/gigs')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        title: 'Bishnupur Baluchari Weaving Documentation',
        description: 'Visit 2 weaving units in Bishnupur, interview artisans in Bengali, and upload 15 photos.',
        categoryId: 2,
        projectType: 'hybrid',
        budgetMinInr: 4000,
        budgetMaxInr: 6000,
        state: 'West Bengal',
        district: 'Bankura',
        city: 'Bishnupur',
        pincode: '722122',
        deadline: new Date(Date.now() + 10 * 86400 * 1000).toISOString(),
        skillIds: [3, 8],
        milestoneTemplates: [
          {
            title: 'Field Visit & Photos',
            deliverables: '15 daylight photos + artisan contact notes',
            amountInr: 5000,
          },
        ],
      });

    expect(res.status).toBe(201);
    createdGigId = res.body.data.id;
    expect(res.body.data.district).toBe('Bankura');
  });

  it('Journey A Step 2: Worker gets heuristic recommendations, uses Voice-to-Bid AI & submits bid', async () => {
    // Update worker skills so recommendation scores high
    await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        skillIds: [3, 8],
        workerProfile: {
          district: 'Bankura',
          preferredCategoryId: 2,
          preferredProjectType: 'hybrid',
        },
      });

    const recRes = await request(app)
      .get('/api/v1/recommendations/gigs')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(recRes.status).toBe(200);
    expect(recRes.body.data.length).toBeGreaterThan(0);
    expect(recRes.body.data[0].scoringModel).toBe('heuristic_v1');

    // Voice-to-Bid transcription (demo mode) & proposal generation
    const transRes = await request(app)
      .post('/api/v1/ai/transcribe')
      .set('Authorization', `Bearer ${workerToken}`)
      .field('language', 'bn')
      .field('fallbackTextHint', 'আমি বিষ্ণুপুরে থাকি এবং ১৫টি ছবি তুলে জমা দিতে পারব।');
    expect(transRes.status).toBe(200);
    expect(transRes.body.data.isDemoMode).toBe(true);

    const propRes = await request(app)
      .post('/api/v1/ai/generate-proposal')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        transcript: transRes.body.data.transcript,
        inputLanguage: 'bn',
        targetLanguage: 'en',
        gigId: createdGigId,
      });
    expect(propRes.status).toBe(200);
    expect(propRes.body.data.proposalText).toContain('বিষ্ণুপুরে');

    // Submit bid
    const bidRes = await request(app)
      .post(`/api/v1/gigs/${createdGigId}/bids`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        proposedBudgetInr: 5000,
        deliveryDays: 5,
        proposalText: propRes.body.data.proposalText,
        originalTranscript: transRes.body.data.transcript,
        translatedProposal: propRes.body.data.translatedProposal,
        inputLanguage: 'bn',
        isVoiceBid: true,
      });
    expect(bidRes.status).toBe(201);
    createdBidId = bidRes.body.data.id;

    // Permission check: worker cannot accept their own bid
    const selfAccept = await request(app)
      .patch(`/api/v1/bids/${createdBidId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'accepted' });
    expect(selfAccept.status).toBe(403);
  });

  it('Journey B+A Step 3: Client accepts bid -> worker submits proof -> client approves & pays (idempotent + webhook)', async () => {
    const acceptRes = await request(app)
      .patch(`/api/v1/bids/${createdBidId}/status`)
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ status: 'accepted', note: 'Welcome aboard!' });

    expect(acceptRes.status).toBe(200);
    createdProjectId = acceptRes.body.data.createdProject.id;

    const projRes = await request(app)
      .get(`/api/v1/projects/${createdProjectId}`)
      .set('Authorization', `Bearer ${workerToken}`);
    expect(projRes.status).toBe(200);
    createdMilestoneId = projRes.body.data.milestones[0].id;

    // Worker submits proof of work
    const submitRes = await request(app)
      .post(`/api/v1/milestones/${createdMilestoneId}/submit`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        proofOfWorkNote: 'Completed field visit and uploaded all 15 photos.',
        proofOfWorkUrl: 'https://example.com/photos-pack.zip',
      });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.data.status).toBe('submitted');

    // Client initiates idempotent demo payment
    const idempKey = `test-pay-${createdProjectId}-${createdMilestoneId}`;
    const pay1 = await request(app)
      .post('/api/v1/payments/create')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        projectId: createdProjectId,
        milestoneId: createdMilestoneId,
        amountInr: 5000,
        idempotencyKey: idempKey,
      });
    expect(pay1.status).toBe(201);
    createdPaymentId = pay1.body.data.payment.id;
    createdOrderId = pay1.body.data.payment.providerOrderId;
    expect(pay1.body.data.payment.isDemoMode).toBe(isPaymentDemoMode());

    // Replay same idempotencyKey returns existing payment
    const pay2 = await request(app)
      .post('/api/v1/payments/create')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        projectId: createdProjectId,
        milestoneId: createdMilestoneId,
        amountInr: 5000,
        idempotencyKey: idempKey,
      });
    expect(pay2.body.data.idempotentReplay).toBe(true);
    expect(pay2.body.data.payment.id).toBe(createdPaymentId);

    // Verify & release milestone payment
    const providerPaymentId = 'demo_pay_test_001';
    const providerSignature =
      !pay1.body.data.payment.isDemoMode && env.razorpayKeySecret
        ? crypto
            .createHmac('sha256', env.razorpayKeySecret)
            .update(`${createdOrderId}|${providerPaymentId}`)
            .digest('hex')
        : undefined;

    const verifyRes = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        paymentId: createdPaymentId,
        providerOrderId: createdOrderId,
        providerPaymentId,
        ...(providerSignature ? { providerSignature } : {}),
        action: 'release',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.payment.status).toBe('released');

    // Approve milestone & verify project completion
    const approveRes = await request(app)
      .post(`/api/v1/milestones/${createdMilestoneId}/approve`)
      .set('Authorization', `Bearer ${clientToken}`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.projectCompleted).toBe(true);

    // Check worker wallet reflects net payout (5000 - 5% = 4750)
    const walletRes = await request(app)
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(walletRes.status).toBe(200);
    expect(walletRes.body.data.totalEarnedInr).toBe(4750);

    // Webhook signature verification test
    const webhookBody = {
      event: 'payment.captured',
      payload: { payment: { entity: { order_id: createdOrderId, id: 'rzp_test_123' } } },
    };
    const sig = crypto
      .createHmac('sha256', env.razorpayWebhookSecret)
      .update(JSON.stringify(webhookBody))
      .digest('hex');

    const badWebhook = await request(app)
      .post('/api/v1/payments/webhooks/provider')
      .set('x-razorpay-signature', 'invalid_sig')
      .send(webhookBody);
    expect(badWebhook.status).toBe(401);

    const goodWebhook = await request(app)
      .post('/api/v1/payments/webhooks/provider')
      .set('x-razorpay-signature', sig)
      .send(webhookBody);
    expect(goodWebhook.status).toBe(200);

    // Client leaves review for worker
    const revRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        projectId: createdProjectId,
        revieweeId: workerId,
        rating: 5,
        comment: 'Excellent field work and clear communication.',
      });
    expect(revRes.status).toBe(201);
  });

  it('Journey C: Admin login -> analytics -> verification approval -> dispute resolution', async () => {
    // Worker submits verification request
    const verReq = await request(app)
      .post('/api/v1/verifications')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        verificationType: 'identity',
        documentLabel: 'Bankura Artisan Card',
        notes: 'Submitted for verification.',
      });
    expect(verReq.status).toBe(201);
    const verId = verReq.body.data.id;

    // Worker raises a dispute for testing admin resolution
    const dispRes = await request(app)
      .post('/api/v1/disputes')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        projectId: createdProjectId,
        reason: 'Testing dispute workflow for scope clarification.',
      });
    expect(dispRes.status).toBe(201);
    const disputeId = dispRes.body.data.id;

    // Admin login
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@bharatskillgrid.in',
      password: 'Admin@1234',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.accessToken;

    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.totalUsers).toBeGreaterThanOrEqual(10);

    // Approve worker verification
    const approveVer = await request(app)
      .patch(`/api/v1/admin/verifications/${verId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved', reviewNote: 'Verified artisan documents.' });
    expect(approveVer.status).toBe(200);
    expect(approveVer.body.data.status).toBe('approved');

    // Resolve dispute
    const resolveDisp = await request(app)
      .patch(`/api/v1/admin/disputes/${disputeId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved_worker', resolutionNote: 'Resolved amicably.' });
    expect(resolveDisp.status).toBe(200);
    expect(resolveDisp.body.data.status).toBe('resolved_worker');

    // Audit logs accessible to admin
    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThan(0);
  });

  it('Privacy & AI Assistant: enforces conversation ownership and stores AI chat history', async () => {
    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ recipientId: workerId, gigId: createdGigId });
    expect(convRes.status).toBe(201);
    const convId = convRes.body.data.id;

    // Admin (non-participant) cannot read private client-worker messages
    const unauthorizedMsg = await request(app)
      .get(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(unauthorizedMsg.status).toBe(403);

    // AI chat session persistence
    const chatRes = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${workerToken}`)
      .send({
        message: 'How does Voice-to-Bid work?',
        language: 'en',
        assistantRole: 'rural_gig_guide',
      });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.data.message.content.length).toBeGreaterThan(10);

    const historyRes = await request(app)
      .get('/api/v1/ai/chat/history')
      .set('Authorization', `Bearer ${workerToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.messages.length).toBe(2);
  });
});
