import { Router } from 'express';
import { getPool } from '../../config/database.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/responses/apiResponse.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let database: 'up' | 'down' = 'down';

    try {
      await getPool().query('SELECT 1');
      database = 'up';
    } catch {
      database = 'down';
    }

    const payload = {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };

    if (database === 'down') {
      return res.status(503).json({
        success: false,
        message: 'Database is unavailable',
        data: payload,
      });
    }

    return sendSuccess(res, payload, 'Server is healthy');
  }),
);

export default router;
