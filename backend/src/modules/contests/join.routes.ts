import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as joinController from './join.controller.js';
import {
  joinContestSchema,
  matchContestParamsSchema,
  matchIdParamsSchema,
} from './join.validation.js';

const router = Router({ mergeParams: true });

router.get(
  '/',
  validate(matchIdParamsSchema, 'params'),
  asyncHandler(joinController.listForMatch),
);

router.get(
  '/my-entries',
  validate(matchIdParamsSchema, 'params'),
  asyncHandler(joinController.myEntries),
);

router.post(
  '/join',
  validate(matchIdParamsSchema, 'params'),
  validate(joinContestSchema),
  asyncHandler(joinController.join),
);

router.get(
  '/:contestId',
  validate(matchContestParamsSchema, 'params'),
  asyncHandler(joinController.detailForMatch),
);

export default router;
