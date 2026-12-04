import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { env } from './config/env.js';
import { csrfProtection, errorHandler } from './middleware/auth.js';
import { getDbMode } from './db/index.js';
import { isPaymentDemoMode } from './services/payment.service.js';

import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import gigsRoutes from './routes/gigs.routes.js';
import bidsRoutes from './routes/bids.routes.js';
import projectsRoutes from './routes/projects.routes.js';
import paymentsRoutes from './routes/payments.routes.js';
import aiRoutes from './routes/ai.routes.js';
import recommendationsRoutes from './routes/recommendations.routes.js';
import socialRoutes from './routes/social.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [
    env.frontendUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || !env.isProd) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(csrfProtection);

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.nodeEnv === 'test' ? 5000 : 400,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/v1', apiLimiter);

  // Serve locally stored media uploads safely
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  // Health Check
  app.get('/api/v1/health', (_req, res) => {
    res.json({
      success: true,
      service: 'BharatSkill-Grid API',
      version: '1.0.0',
      database: getDbMode(),
      integrations: {
        geminiAi: env.geminiApiKey ? 'live' : 'demo_mode',
        payments: isPaymentDemoMode() ? 'demo_mode' : 'razorpay',
        googleMaps: env.googleMapsApiKey ? 'configured' : 'location_card_fallback',
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Mount v1 API routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1', usersRoutes);
  app.use('/api/v1/gigs', gigsRoutes);
  app.use('/api/v1', bidsRoutes);
  app.use('/api/v1', projectsRoutes);
  app.use('/api/v1', paymentsRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/recommendations', recommendationsRoutes);
  app.use('/api/v1', socialRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use('/api/v1', (_req, res) => {
    res.status(404).json({
      success: false,
      code: 'ROUTE_NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  app.use(errorHandler);
  return app;
}
