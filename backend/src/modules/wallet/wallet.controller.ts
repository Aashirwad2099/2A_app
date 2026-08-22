import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/responses/apiResponse.js';
import { AppError } from '../../shared/errors/AppError.js';
import * as walletService from './wallet.service.js';
import type {
  ConvertAffiliationBody,
  CreditWalletBody,
  UpdateWithdrawalStatusBody,
  WithdrawBody,
} from './wallet.validation.js';

export async function getMyWallet(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await walletService.getWalletOverview(req.user.sub);
  return sendSuccess(res, data, 'Wallet');
}

export async function credit(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const body = req.body as CreditWalletBody;
  const userId = body.userId ?? req.user.sub;
  const wallet = await walletService.creditDeposit({
    userId,
    amount: body.amount,
    note: body.note,
  });
  return sendSuccess(res, wallet, 'Deposit wallet credited');
}

export async function convertAffiliation(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const body = req.body as ConvertAffiliationBody;
  const wallet = await walletService.convertAffiliationToDeposit(req.user.sub, body.amount);
  return sendSuccess(res, wallet, 'Affiliation converted to deposit');
}

export async function withdraw(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const body = req.body as WithdrawBody;
  const data = await walletService.requestWithdraw(req.user.sub, {
    amount: body.amount,
    from: body.from,
    note: body.note,
  });
  return sendSuccess(res, data, 'Withdrawal requested');
}

export async function myWithdrawals(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await walletService.listMyWithdrawals(req.user.sub);
  return sendSuccess(res, data, 'My withdrawals');
}

export async function listAdminWithdrawals(req: Request, res: Response): Promise<Response> {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const data = await walletService.listAdminWithdrawals(status);
  return sendSuccess(res, data, 'Withdrawals');
}

export async function updateWithdrawal(req: Request, res: Response): Promise<Response> {
  const body = req.body as UpdateWithdrawalStatusBody;
  const data = await walletService.updateWithdrawalStatus(
    String(req.params.id),
    body.status,
    body.note,
  );
  return sendSuccess(res, data, `Withdrawal ${body.status}`);
}
