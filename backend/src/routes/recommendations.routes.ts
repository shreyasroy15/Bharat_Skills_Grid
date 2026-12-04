import { Router } from 'express';
import { asyncHandler, ok } from '../utils/errors.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { getRecommendedGigsForWorker } from '../services/recommendation.service.js';

const router = Router();

router.get(
  '/gigs',
  authenticate,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 10));
    const items = await getRecommendedGigsForWorker(req.user!.sub, limit);
    return ok(res, items);
  })
);

export default router;
