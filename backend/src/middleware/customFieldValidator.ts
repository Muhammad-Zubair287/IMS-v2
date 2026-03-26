/// <reference path="../types/express.d.ts" />
import type { NextFunction, Request, Response } from 'express'
import { ValidationError } from '@/utils/errors'
import type { CustomFieldEntityType } from '@/modules/customFields/customField.types'
import { customFieldRepository } from '@/modules/customFields/customField.repository'

function isIsoDateString(value: string): boolean {
  return !Number.isNaN(Date.parse(value))
}

export function customFieldValidator(entityType: CustomFieldEntityType) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const customFields = req.body?.customFields

    if (!customFields) {
      next()
      return
    }

    if (typeof customFields !== 'object' || Array.isArray(customFields)) {
      throw new ValidationError('customFields must be an object')
    }

    const definitions = await customFieldRepository.listByEntityType(req.user!.tenantId, entityType, false)
    const fieldMap = new Map(definitions.map((field) => [field.key, field]))

    for (const [key, value] of Object.entries(customFields as Record<string, unknown>)) {
      const definition = fieldMap.get(key)
      if (!definition) {
        throw new ValidationError(`Unknown custom field key: ${key}`)
      }

      if (value === null || value === undefined || value === '') {
        if (definition.required) {
          throw new ValidationError(`Custom field '${key}' is required`)
        }
        continue
      }

      switch (definition.type) {
        case 'text':
          if (typeof value !== 'string') throw new ValidationError(`Custom field '${key}' must be text`)
          break
        case 'number':
          if (typeof value !== 'number') throw new ValidationError(`Custom field '${key}' must be a number`)
          break
        case 'boolean':
          if (typeof value !== 'boolean') throw new ValidationError(`Custom field '${key}' must be boolean`)
          break
        case 'date':
          if (typeof value !== 'string' || !isIsoDateString(value)) {
            throw new ValidationError(`Custom field '${key}' must be an ISO date string`)
          }
          break
        case 'url':
          if (typeof value !== 'string') throw new ValidationError(`Custom field '${key}' must be a URL string`)
          break
        case 'email':
          if (typeof value !== 'string' || !value.includes('@')) {
            throw new ValidationError(`Custom field '${key}' must be a valid email string`)
          }
          break
        case 'select': {
          if (typeof value !== 'string') {
            throw new ValidationError(`Custom field '${key}' must be a string option value`)
          }
          const optionValues = new Set((definition.options ?? []).map((option) => option.value))
          if (!optionValues.has(value)) {
            throw new ValidationError(`Custom field '${key}' has an invalid option value`)
          }
          break
        }
        case 'multi_select': {
          if (!Array.isArray(value)) {
            throw new ValidationError(`Custom field '${key}' must be an array of option values`)
          }
          const optionValues = new Set((definition.options ?? []).map((option) => option.value))
          for (const item of value) {
            if (typeof item !== 'string' || !optionValues.has(item)) {
              throw new ValidationError(`Custom field '${key}' contains an invalid option value`)
            }
          }
          break
        }
        default:
          throw new ValidationError(`Unsupported custom field type for key '${key}'`)
      }
    }

    next()
  }
}
