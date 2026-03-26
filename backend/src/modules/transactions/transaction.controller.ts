/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { transactionService } from './transaction.service'
import { sendSuccess } from '@/utils/apiResponse'
import type {
  ListTransactionsInput,
  StockInInput,
  StockOutInput,
  TransferInput,
  AdjustmentInput,
} from './transaction.schema'

export const listTransactions = async (req: Request, res: Response): Promise<void> => {
  const query = req.query as unknown as ListTransactionsInput
  const tenantId = req.user!.tenantId
  const result = await transactionService.list(tenantId, query)
  sendSuccess(res, result.transactions, 200, { cursor: result.nextCursor, total: result.total })
}

export const getTransactionStats = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const stats = await transactionService.getStats(tenantId)
  sendSuccess(res, stats)
}

export const getTransaction = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const { id } = req.params
  const tx = await transactionService.getById(tenantId, id)
  sendSuccess(res, tx)
}

export const createStockIn = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as StockInInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const tx = await transactionService.createStockIn(tenantId, userId, body)
  sendSuccess(res, tx, 201)
}

export const createStockOut = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as StockOutInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const tx = await transactionService.createStockOut(tenantId, userId, body)
  sendSuccess(res, tx, 201)
}

export const createTransfer = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as TransferInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const tx = await transactionService.createTransfer(tenantId, userId, body, {
    features: req.user!.features,
    tier: req.user!.tier,
  })
  sendSuccess(res, tx, 201)
}

export const createAdjustment = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as AdjustmentInput
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const tx = await transactionService.createAdjustment(tenantId, userId, body)
  sendSuccess(res, tx, 201)
}

export const approveTransaction = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params
  const tx = await transactionService.approve(tenantId, userId, id)
  sendSuccess(res, tx)
}

export const rejectTransaction = async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.user!.tenantId
  const userId = req.user!.sub
  const { id } = req.params
  const { reason } = req.body as { reason?: string }
  const tx = await transactionService.reject(tenantId, userId, id, reason)
  sendSuccess(res, tx)
}
