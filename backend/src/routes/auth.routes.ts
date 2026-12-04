import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { eq, and, isNull } from 'drizzle-orm';
import { getDb, schema } from '../db/index.js';
import { asyncHandler, AppError, ok, created } from '../utils/errors.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/schemas.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateRandomToken,
  setAuthCookies,
  clearAuthCookies,
} from '../utils/jwt.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { env } from '../config/env.js';

const router = Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const db = getDb();

    const emailLower = body.email.toLowerCase();
    const [existing] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, emailLower))
      .limit(1);

    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const verifyTokenRaw = generateRandomToken(24);

    const newUser = await db.transaction(async (tx) => {
      const [insertedUser] = await tx
        .insert(schema.users)
        .values({
          name: body.name,
          email: emailLower,
          phone: body.phone ?? null,
          passwordHash,
          role: body.role,
          activeViewRole: body.role,
          preferredLanguage: body.preferredLanguage,
          isEmailVerified: false,
        })
        .returning();

      if (body.role === 'worker') {
        await tx.insert(schema.workerProfiles).values({
          userId: insertedUser.id,
          district: body.district ?? 'Bankura',
          state: body.state ?? 'West Bengal',
          languagesSpoken: [body.preferredLanguage],
        });
      } else {
        await tx.insert(schema.clientProfiles).values({
          userId: insertedUser.id,
          organizationName: body.organizationName ?? body.name,
          district: body.district ?? 'Kolkata',
          state: body.state ?? 'West Bengal',
        });
      }

      await tx.insert(schema.authTokens).values({
        userId: insertedUser.id,
        tokenType: 'email_verify',
        tokenHash: hashToken(verifyTokenRaw),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      return insertedUser;
    });

    const payload = {
      sub: newUser.id,
      email: newUser.email,
      role: newUser.role as 'worker' | 'client' | 'admin',
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await db.insert(schema.authTokens).values({
      userId: newUser.id,
      tokenType: 'refresh',
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    setAuthCookies(res, accessToken, refreshToken);

    await logAudit({
      actorUserId: newUser.id,
      action: 'user_registered',
      entityType: 'user',
      entityId: newUser.id,
      details: { role: newUser.role },
      ipAddress: req.ip,
    });

    return created(
      res,
      {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          activeViewRole: newUser.activeViewRole,
          preferredLanguage: newUser.preferredLanguage,
          isEmailVerified: newUser.isEmailVerified,
        },
        accessToken,
        // Include verification preview token only in non-production / demo email mode
        ...(env.smtpHost ? {} : { demoEmailVerificationToken: verifyTokenRaw }),
      },
      'Account created successfully.'
    );
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const db = getDb();
    const emailLower = body.email.toLowerCase();

    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, emailLower))
      .limit(1);

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive || user.status === 'suspended') {
      throw new AppError('Your account has been suspended. Contact support.', 403, 'ACCOUNT_SUSPENDED');
    }

    const passwordValid = await bcrypt.compare(body.password, user.passwordHash);
    if (!passwordValid) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role as 'worker' | 'client' | 'admin',
    };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await db.insert(schema.authTokens).values({
      userId: user.id,
      tokenType: 'refresh',
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await db
      .update(schema.users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.users.id, user.id));

    setAuthCookies(res, accessToken, refreshToken);

    await logAudit({
      actorUserId: user.id,
      action: 'user_login',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip,
    });

    return ok(
      res,
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          activeViewRole: user.activeViewRole,
          preferredLanguage: user.preferredLanguage,
          avatarUrl: user.avatarUrl,
          isEmailVerified: user.isEmailVerified,
        },
        accessToken,
      },
      'Logged in successfully.'
    );
  })
);

router.post(
  '/logout',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const refreshToken = req.cookies?.bsg_refresh;
    if (typeof refreshToken === 'string' && refreshToken.length > 0) {
      const db = getDb();
      await db
        .update(schema.authTokens)
        .set({ usedAt: new Date() })
        .where(eq(schema.authTokens.tokenHash, hashToken(refreshToken)));
    }
    clearAuthCookies(res);
    return ok(res, { loggedOut: true }, 'Logged out successfully.');
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const rawRefresh = req.cookies?.bsg_refresh || req.body?.refreshToken;
    if (!rawRefresh || typeof rawRefresh !== 'string') {
      throw new AppError('Refresh token missing.', 401, 'MISSING_REFRESH_TOKEN');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefresh);
    } catch {
      throw new AppError('Invalid or expired refresh token.', 401, 'INVALID_REFRESH_TOKEN');
    }

    const db = getDb();
    const tokenHash = hashToken(rawRefresh);
    const [stored] = await db
      .select()
      .from(schema.authTokens)
      .where(
        and(
          eq(schema.authTokens.tokenHash, tokenHash),
          eq(schema.authTokens.tokenType, 'refresh'),
          isNull(schema.authTokens.usedAt)
        )
      )
      .limit(1);

    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError('Refresh session expired or revoked.', 401, 'REFRESH_REVOKED');
    }

    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, decoded.sub))
      .limit(1);

    if (!user || !user.isActive) {
      throw new AppError('User account inactive.', 403, 'ACCOUNT_INACTIVE');
    }

    // Rotate refresh token
    await db
      .update(schema.authTokens)
      .set({ usedAt: new Date() })
      .where(eq(schema.authTokens.id, stored.id));

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role as 'worker' | 'client' | 'admin',
    };
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);

    await db.insert(schema.authTokens).values({
      userId: user.id,
      tokenType: 'refresh',
      tokenHash: hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    setAuthCookies(res, newAccessToken, newRefreshToken);
    return ok(res, { accessToken: newAccessToken }, 'Session refreshed.');
  })
);

router.post(
  '/verify-email',
  asyncHandler(async (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    if (!token) {
      throw new AppError('Verification token is required.', 400, 'TOKEN_REQUIRED');
    }

    const db = getDb();
    const [stored] = await db
      .select()
      .from(schema.authTokens)
      .where(
        and(
          eq(schema.authTokens.tokenHash, hashToken(token)),
          eq(schema.authTokens.tokenType, 'email_verify'),
          isNull(schema.authTokens.usedAt)
        )
      )
      .limit(1);

    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError('Verification link is invalid or expired.', 400, 'INVALID_VERIFY_TOKEN');
    }

    await db.transaction(async (tx) => {
      await tx
        .update(schema.authTokens)
        .set({ usedAt: new Date() })
        .where(eq(schema.authTokens.id, stored.id));

      await tx
        .update(schema.users)
        .set({ isEmailVerified: true, updatedAt: new Date() })
        .where(eq(schema.users.id, stored.userId));
    });

    return ok(res, { verified: true }, 'Email verified successfully.');
  })
);

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const body = forgotPasswordSchema.parse(req.body);
    const db = getDb();
    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, body.email.toLowerCase()))
      .limit(1);

    let demoResetToken: string | undefined;
    if (user) {
      const rawToken = generateRandomToken(24);
      await db.insert(schema.authTokens).values({
        userId: user.id,
        tokenType: 'password_reset',
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      if (!env.smtpHost) {
        demoResetToken = rawToken;
      }
    }

    return ok(
      res,
      {
        requested: true,
        ...(demoResetToken ? { demoResetToken, demoModeNotice: 'SMTP not configured; reset token returned for local demo testing.' } : {}),
      },
      'If an account exists for that email, password reset instructions have been issued.'
    );
  })
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const body = resetPasswordSchema.parse(req.body);
    const db = getDb();
    const [stored] = await db
      .select()
      .from(schema.authTokens)
      .where(
        and(
          eq(schema.authTokens.tokenHash, hashToken(body.token)),
          eq(schema.authTokens.tokenType, 'password_reset'),
          isNull(schema.authTokens.usedAt)
        )
      )
      .limit(1);

    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError('Reset token is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 10);
    await db.transaction(async (tx) => {
      await tx
        .update(schema.authTokens)
        .set({ usedAt: new Date() })
        .where(eq(schema.authTokens.id, stored.id));

      await tx
        .update(schema.users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(schema.users.id, stored.userId));
    });

    await logAudit({
      actorUserId: stored.userId,
      action: 'password_reset',
      entityType: 'user',
      entityId: stored.userId,
      ipAddress: req.ip,
    });

    return ok(res, { reset: true }, 'Password updated successfully.');
  })
);

router.get(
  '/session',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    return ok(res, { user: req.user });
  })
);

export default router;
