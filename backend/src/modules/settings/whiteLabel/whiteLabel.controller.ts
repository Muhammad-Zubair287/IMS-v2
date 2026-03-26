/// <reference path="../../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { whiteLabelService } from './whiteLabel.service'
import type { PatchWhiteLabelInput } from './whiteLabel.schema'

export async function getWhiteLabelConfig(req: Request, res: Response): Promise<void> {
  const result = await whiteLabelService.getWhiteLabelConfig(req.user!.tenantId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, result)
}

export async function patchWhiteLabelConfig(req: Request, res: Response): Promise<void> {
  const input = req.body as PatchWhiteLabelInput

  const result = await whiteLabelService.patchWhiteLabelConfig(
    req.user!.tenantId,
    input,
    req.user!.sub,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )

  sendSuccess(res, result)
}

export async function getWhiteLabelDomainStatus(req: Request, res: Response): Promise<void> {
  const result = await whiteLabelService.getDomainStatus(req.user!.tenantId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, result)
}

export async function verifyWhiteLabelEmailDomain(req: Request, res: Response): Promise<void> {
  const result = await whiteLabelService.verifyEmailDomain(req.user!.tenantId, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, result, 202)
}
