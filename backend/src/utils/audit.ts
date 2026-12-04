import { getDb, schema } from '../db/index.js';

export async function logAudit(params: {
  actorUserId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(schema.auditLogs).values({
      actorUserId: params.actorUserId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
      details: params.details ?? {},
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('Audit log insert warning:', err);
  }
}

export async function createNotification(params: {
  userId: number;
  type: string;
  title: string;
  message: string;
  linkUrl?: string;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(schema.notifications).values({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      linkUrl: params.linkUrl ?? null,
    });
  } catch (err) {
    console.error('Notification insert warning:', err);
  }
}
