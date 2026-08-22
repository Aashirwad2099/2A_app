import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { requireAuth } from '../../shared/middlewares/requireAuth.js';
import * as matchesController from './matches.controller.js';
import { fantasyRoutes } from '../fantasy/index.js';
import { contestJoinRoutes } from '../contests/index.js';

const router = Router();

router.use(requireAuth);

router.get('/home', asyncHandler(matchesController.getHome));
router.get('/live', asyncHandler(matchesController.getLive));
router.get('/upcoming', asyncHandler(matchesController.getUpcoming));
router.post('/sync', asyncHandler(matchesController.sync));

router.use('/:matchId/contests', contestJoinRoutes);
router.use('/:matchId', fantasyRoutes);

export default router;
