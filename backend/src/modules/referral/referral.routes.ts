import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { requireAuth } from '../../shared/middlewares/requireAuth.js';
import { requireAdmin } from '../../shared/middlewares/requireAdmin.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as referralController from './referral.controller.js';
import { upsertReferralRateSchema } from './referral.validation.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/', asyncHandler(referralController.listRates));
router.patch(
  '/',
  validate(upsertReferralRateSchema),
  asyncHandler(referralController.upsertRate),
);

export default router;
