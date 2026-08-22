import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as fantasyController from './fantasy.controller.js';
import { saveFantasyTeamSchema } from './fantasy.validation.js';

const router = Router({ mergeParams: true });

router.get('/squad', asyncHandler(fantasyController.getSquad));
router.post('/squad/sync', asyncHandler(fantasyController.syncSquad));

router.get('/my-teams', asyncHandler(fantasyController.listMyTeams));
router.post(
  '/my-teams',
  validate(saveFantasyTeamSchema),
  asyncHandler(fantasyController.createMyTeam),
);
router.get('/my-teams/:teamId', asyncHandler(fantasyController.getMyTeam));
router.put(
  '/my-teams/:teamId',
  validate(saveFantasyTeamSchema),
  asyncHandler(fantasyController.updateMyTeam),
);

export default router;
