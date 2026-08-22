import { Router } from 'express';
import { authRoutes } from '../modules/auth/index.js';
import { matchesRoutes } from '../modules/matches/index.js';
import { adminContestsRoutes, contestsRoutes } from '../modules/contests/index.js';
import { walletRoutes } from '../modules/wallet/index.js';
import { referralAdminRoutes } from '../modules/referral/index.js';
import healthRoutes from '../modules/health/health.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/matches', matchesRoutes);
router.use('/contests', contestsRoutes);
router.use('/admin/contests', adminContestsRoutes);
router.use('/admin/referral-rates', referralAdminRoutes);
router.use('/wallet', walletRoutes);

export default router;
