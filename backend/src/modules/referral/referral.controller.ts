import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/responses/apiResponse.js';
import * as referralService from './referral.service.js';
import type { UpsertReferralRateBody } from './referral.validation.js';

export async function listRates(_req: Request, res: Response): Promise<Response> {
  const data = await referralService.listRates();
  return sendSuccess(res, data, 'Referral commission rates');
}

export async function upsertRate(req: Request, res: Response): Promise<Response> {
  const body = req.body as UpsertReferralRateBody;
  const data = await referralService.upsertRate(body);
  return sendSuccess(res, data, 'Referral rate saved');
}
