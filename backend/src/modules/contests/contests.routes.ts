import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { requireAuth } from '../../shared/middlewares/requireAuth.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as contestsController from './contests.controller.js';
import { contestIdParamsSchema, listContestsQuerySchema } from './contests.validation.js';
import { roomIdParamsSchema } from './join.validation.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/',
  validate(listContestsQuerySchema, 'query'),
  asyncHandler(contestsController.listActive),
);

router.get('/my', asyncHandler(contestsController.listMyContests));

router.get(
  '/my/rooms/:roomId',
  validate(roomIdParamsSchema, 'params'),
  asyncHandler(contestsController.getMyContestRoom),
);

router.get(
  '/:id',
  validate(contestIdParamsSchema, 'params'),
  asyncHandler(contestsController.getActive),
);

export default router;
