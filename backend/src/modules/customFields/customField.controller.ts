/// <reference path="../../types/express.d.ts" />
import type { Request, Response } from 'express'
import { sendSuccess } from '@/utils/apiResponse'
import { NotFoundError } from '@/utils/errors'
import { customFieldService } from './customField.service'
import type {
  CreateCustomFieldInput,
  ListCustomFieldsQuery,
  ReorderCustomFieldsInput,
  UpdateCustomFieldInput,
} from './customField.types'

export async function listCustomFields(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as ListCustomFieldsQuery

  const fields = await customFieldService.listCustomFields(req.user!.tenantId, query, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, fields)
}

export async function createCustomField(req: Request, res: Response): Promise<void> {
  const input = req.body as CreateCustomFieldInput

  const field = await customFieldService.createCustomField(
    req.user!.tenantId,
    input,
    req.user!.sub,
    {
      features: req.user!.features,
      tier: req.user!.tier,
    },
  )

  sendSuccess(res, field, 201)
}

export async function getCustomField(req: Request, res: Response): Promise<void> {
  const field = await customFieldService.getCustomField(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  if (!field) {
    throw new NotFoundError('Custom field')
  }

  sendSuccess(res, field)
}

export async function updateCustomField(req: Request, res: Response): Promise<void> {
  const input = req.body as UpdateCustomFieldInput

  const field = await customFieldService.updateCustomField(req.user!.tenantId, req.params.id, input, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  if (!field) {
    throw new NotFoundError('Custom field')
  }

  sendSuccess(res, field)
}

export async function deleteCustomField(req: Request, res: Response): Promise<void> {
  const field = await customFieldService.deleteCustomField(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  if (!field) {
    throw new NotFoundError('Custom field')
  }

  sendSuccess(res, { success: true })
}

export async function reactivateCustomField(req: Request, res: Response): Promise<void> {
  const field = await customFieldService.reactivateCustomField(req.user!.tenantId, req.params.id, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  if (!field) {
    throw new NotFoundError('Custom field')
  }

  sendSuccess(res, field)
}

export async function reorderCustomFields(req: Request, res: Response): Promise<void> {
  const input = req.body as ReorderCustomFieldsInput
  const entityType = req.query.entityType as CreateCustomFieldInput['entityType']

  await customFieldService.reorderCustomFields(req.user!.tenantId, entityType, input, {
    features: req.user!.features,
    tier: req.user!.tier,
  })

  sendSuccess(res, { success: true })
}
