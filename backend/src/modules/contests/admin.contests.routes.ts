import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { requireAuth } from '../../shared/middlewares/requireAuth.js';
import { requireAdmin } from '../../shared/middlewares/requireAdmin.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as contestsController from './contests.controller.js';
import {
  contestIdParamsSchema,
  createContestSchema,
  listContestsQuerySchema,
  updateContestSchema,
  updateContestStatusSchema,
} from './contests.validation.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get(
  '/',
  validate(listContestsQuerySchema, 'query'),
  asyncHandler(contestsController.listAdmin),
);

router.post(
  '/',
  validate(createContestSchema),
  asyncHandler(contestsController.create),
);

router.get(
  '/:id',
  validate(contestIdParamsSchema, 'params'),
  asyncHandler(contestsController.getAdmin),
);

router.patch(
  '/:id',
  validate(contestIdParamsSchema, 'params'),
  validate(updateContestSchema),
  asyncHandler(contestsController.update),
);

router.patch(
  '/:id/status',
  validate(contestIdParamsSchema, 'params'),
  validate(updateContestStatusSchema),
  asyncHandler(contestsController.updateStatus),
);

export default router;
