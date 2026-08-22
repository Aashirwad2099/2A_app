import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../shared/responses/apiResponse.js';
import * as authService from './auth.service.js';
import type {
  ForgotPasswordInput,
  ForgotPasswordResendOtpInput,
  ForgotPasswordVerifyOtpInput,
  LoginInput,
  RegisterStartInput,
  RegisterUsernameInput,
  ResendOtpInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from './auth.validation.js';

export async function registerStart(req: Request, res: Response): Promise<Response> {
  const result = await authService.startRegistration(req.body as RegisterStartInput);
  return sendSuccess(res, result, result.message);
}

export async function registerUsername(req: Request, res: Response): Promise<Response> {
  const result = await authService.setUsername(req.body as RegisterUsernameInput);
  return sendSuccess(res, result, result.message);
}

export async function registerVerifyOtp(req: Request, res: Response): Promise<Response> {
  const result = await authService.verifyEmailOtp(req.body as VerifyOtpInput);
  return sendCreated(res, result, result.message);
}

export async function registerResendOtp(req: Request, res: Response): Promise<Response> {
  const result = await authService.resendEmailOtp(req.body as ResendOtpInput);
  return sendSuccess(res, result, result.message);
}

export async function login(req: Request, res: Response): Promise<Response> {
  const result = await authService.login(req.body as LoginInput);
  return sendSuccess(res, result, result.message);
}

export async function forgotPassword(req: Request, res: Response): Promise<Response> {
  const result = await authService.forgotPassword(req.body as ForgotPasswordInput);
  return sendSuccess(res, result, result.message);
}

export async function forgotPasswordVerifyOtp(req: Request, res: Response): Promise<Response> {
  const result = await authService.verifyForgotPasswordOtp(
    req.body as ForgotPasswordVerifyOtpInput,
  );
  return sendSuccess(res, result, result.message);
}

export async function forgotPasswordResendOtp(req: Request, res: Response): Promise<Response> {
  const result = await authService.resendForgotPasswordOtp(
    req.body as ForgotPasswordResendOtpInput,
  );
  return sendSuccess(res, result, result.message);
}

export async function resetPassword(req: Request, res: Response): Promise<Response> {
  const result = await authService.resetPassword(req.body as ResetPasswordInput);
  return sendSuccess(res, result, result.message);
}
