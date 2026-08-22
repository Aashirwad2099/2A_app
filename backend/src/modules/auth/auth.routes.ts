import { Router } from 'express';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { validate } from '../../shared/middlewares/validate.js';
import * as authController from './auth.controller.js';
import {
  forgotPasswordResendOtpSchema,
  forgotPasswordSchema,
  forgotPasswordVerifyOtpSchema,
  loginSchema,
  registerStartSchema,
  registerUsernameSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from './auth.validation.js';

const router = Router();

router.post(
  '/register/start',
  validate(registerStartSchema),
  asyncHandler(authController.registerStart),
);

router.post(
  '/register/username',
  validate(registerUsernameSchema),
  asyncHandler(authController.registerUsername),
);

router.post(
  '/register/verify-otp',
  validate(verifyOtpSchema),
  asyncHandler(authController.registerVerifyOtp),
);

router.post(
  '/register/resend-otp',
  validate(resendOtpSchema),
  asyncHandler(authController.registerResendOtp),
);

router.post('/login', validate(loginSchema), asyncHandler(authController.login));

router.post(
  '/forgot-password',
  validate(forgotPasswordSchema),
  asyncHandler(authController.forgotPassword),
);

router.post(
  '/forgot-password/verify-otp',
  validate(forgotPasswordVerifyOtpSchema),
  asyncHandler(authController.forgotPasswordVerifyOtp),
);

router.post(
  '/forgot-password/resend-otp',
  validate(forgotPasswordResendOtpSchema),
  asyncHandler(authController.forgotPasswordResendOtp),
);

router.post(
  '/forgot-password/reset',
  validate(resetPasswordSchema),
  asyncHandler(authController.resetPassword),
);

export default router;
