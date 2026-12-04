import { Router } from 'express';
import { eq, desc, and } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok } from '../utils/errors.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { uploadAudioMiddleware, saveAudioBufferToDisk } from '../middleware/upload.js';
import {
  aiTranslateSchema,
  aiGenerateProposalSchema,
  aiChatSchema,
} from '../validators/schemas.js';
import {
  transcribeAudio,
  translateText,
  generateProposalFromTranscript,
  generateAssistantReply,
} from '../services/ai.service.js';
import type { SupportedLanguage } from '../types/index.js';

const router = Router();

// Transcribe voice recording for Voice-to-Bid
router.post(
  '/transcribe',
  authenticate,
  uploadAudioMiddleware.single('audio'),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const language = (['en', 'bn', 'hi'].includes(req.body?.language)
      ? req.body.language
      : 'en') as SupportedLanguage;
    const fallbackTextHint = typeof req.body?.fallbackTextHint === 'string' ? req.body.fallbackTextHint : undefined;
    const durationSeconds = Number(req.body?.durationSeconds) || null;

    if (durationSeconds && durationSeconds > 120) {
      throw new AppError('Recording exceeds the 120-second limit.', 400, 'RECORDING_TOO_LONG');
    }

    let audioAssetId: number | null = null;
    let audioUrl: string | null = null;

    if (req.file) {
      const saved = saveAudioBufferToDisk(req.file.buffer, req.file.mimetype);
      const db = getDb();
      const [asset] = await db
        .insert(schema.mediaAssets)
        .values({
          ownerUserId: req.user!.sub,
          assetType: 'audio_bid',
          mimeType: req.file.mimetype.split(';')[0].trim(),
          fileName: saved.fileName,
          sizeBytes: req.file.size,
          storageProvider: 'local',
          url: saved.relativeUrl,
          durationSeconds,
        })
        .returning();
      audioAssetId = asset.id;
      audioUrl = asset.url;
    }

    const result = await transcribeAudio({
      audioBuffer: req.file?.buffer,
      mimeType: req.file?.mimetype,
      language,
      fallbackTextHint,
    });

    return ok(res, {
      ...result,
      audioAssetId,
      audioUrl,
    });
  })
);

router.post(
  '/translate',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = aiTranslateSchema.parse(req.body);
    const result = await translateText(body);
    return ok(res, result);
  })
);

router.post(
  '/generate-proposal',
  authenticate,
  asyncHandler(async (req, res) => {
    const body = aiGenerateProposalSchema.parse(req.body);
    let gigTitle = body.gigTitle;

    if (!gigTitle && body.gigId) {
      const db = getDb();
      const [gig] = await db
        .select({ title: schema.gigs.title })
        .from(schema.gigs)
        .where(eq(schema.gigs.id, body.gigId))
        .limit(1);
      gigTitle = gig?.title;
    }

    const result = await generateProposalFromTranscript({
      transcript: body.transcript,
      inputLanguage: body.inputLanguage,
      targetLanguage: body.targetLanguage,
      gigTitle,
    });

    return ok(res, result);
  })
);

router.post(
  '/chat',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = aiChatSchema.parse(req.body);
    const db = getDb();
    const userId = req.user!.sub;

    let sessionId = body.sessionId;
    if (sessionId) {
      const [session] = await db
        .select()
        .from(schema.aiChatSessions)
        .where(and(eq(schema.aiChatSessions.id, sessionId), eq(schema.aiChatSessions.userId, userId)))
        .limit(1);
      if (!session) {
        throw new AppError('AI chat session not found.', 404, 'SESSION_NOT_FOUND');
      }
    } else {
      const [createdSession] = await db
        .insert(schema.aiChatSessions)
        .values({
          userId,
          assistantRole: body.assistantRole,
          language: body.language,
          title: body.message.slice(0, 60),
        })
        .returning();
      sessionId = createdSession.id;
    }

    const priorMessages = await db
      .select()
      .from(schema.aiChatMessages)
      .where(eq(schema.aiChatMessages.sessionId, sessionId))
      .orderBy(schema.aiChatMessages.createdAt);

    await db.insert(schema.aiChatMessages).values({
      sessionId,
      sender: 'user',
      content: body.message,
      isDemoMode: false,
    });

    const aiResponse = await generateAssistantReply({
      message: body.message,
      language: body.language,
      assistantRole: body.assistantRole,
      history: priorMessages.map((m) => ({ sender: m.sender, content: m.content })),
    });

    const [savedAssistantMsg] = await db
      .insert(schema.aiChatMessages)
      .values({
        sessionId,
        sender: 'assistant',
        content: aiResponse.reply,
        isDemoMode: aiResponse.isDemoMode,
      })
      .returning();

    await db
      .update(schema.aiChatSessions)
      .set({ updatedAt: new Date(), assistantRole: body.assistantRole, language: body.language })
      .where(eq(schema.aiChatSessions.id, sessionId));

    return ok(res, {
      sessionId,
      message: savedAssistantMsg,
      isDemoMode: aiResponse.isDemoMode,
      notice: aiResponse.notice,
    });
  })
);

router.get(
  '/chat/history',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.sub;

    const sessions = await db
      .select()
      .from(schema.aiChatSessions)
      .where(eq(schema.aiChatSessions.userId, userId))
      .orderBy(desc(schema.aiChatSessions.updatedAt));

    const requestedSessionId = Number(req.query.sessionId) || sessions[0]?.id;
    let messages: Array<typeof schema.aiChatMessages.$inferSelect> = [];

    if (requestedSessionId) {
      const ownsSession = sessions.some((s) => s.id === requestedSessionId);
      if (!ownsSession) {
        throw new AppError('Unauthorized access to chat session.', 403, 'FORBIDDEN');
      }
      messages = await db
        .select()
        .from(schema.aiChatMessages)
        .where(eq(schema.aiChatMessages.sessionId, requestedSessionId))
        .orderBy(schema.aiChatMessages.createdAt);
    }

    return ok(res, {
      sessions,
      activeSessionId: requestedSessionId ?? null,
      messages,
    });
  })
);

router.delete(
  '/chat/history/:sessionId',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const sessionId = Number(req.params.sessionId);
    const db = getDb();
    const [session] = await db
      .select()
      .from(schema.aiChatSessions)
      .where(and(eq(schema.aiChatSessions.id, sessionId), eq(schema.aiChatSessions.userId, req.user!.sub)))
      .limit(1);

    if (!session) throw new AppError('Chat session not found.', 404, 'NOT_FOUND');
    await db.delete(schema.aiChatSessions).where(eq(schema.aiChatSessions.id, sessionId));
    return ok(res, { cleared: true });
  })
);

export default router;
