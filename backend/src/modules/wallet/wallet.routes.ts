import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { requireAuth } from '../../shared/middlewares/requireAuth.js';
import { requireAdmin } from '../../shared/middlewares/requireAdmin.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as walletController from './wallet.controller.js';
import {
  convertAffiliationSchema,
  creditWalletSchema,
  updateWithdrawalStatusSchema,
  withdrawSchema,
} from './wallet.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(walletController.getMyWallet));

router.post(
  '/credit',
  requireAdmin,
  validate(creditWalletSchema),
  asyncHandler(walletController.credit),
);

router.post(
  '/affiliation/convert',
  validate(convertAffiliationSchema),
  asyncHandler(walletController.convertAffiliation),
);

router.post('/withdraw', validate(withdrawSchema), asyncHandler(walletController.withdraw));

router.get('/withdrawals', asyncHandler(walletController.myWithdrawals));

router.get(
  '/admin/withdrawals',
  requireAdmin,
  asyncHandler(walletController.listAdminWithdrawals),
);

router.patch(
  '/admin/withdrawals/:id',
  requireAdmin,
  validate(updateWithdrawalStatusSchema),
  asyncHandler(walletController.updateWithdrawal),
);

export default router;
