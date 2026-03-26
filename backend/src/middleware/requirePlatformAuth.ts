/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import type { PlatformPermission } from '@/constants/platform'
import { sendError } from '@/utils/apiResponse'

export const requirePlatformAuth =
  (permission?: PlatformPermission) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user

    if (!user || user.type !== 'platform' || !user.isAdmin) {
      sendError(res, 401, 'UNAUTHORIZED', 'Platform authentication required')
      return
    }

    if (permission) {
      const userPermissions = Array.isArray(user.permissions) ? user.permissions : []
      if (!userPermissions.includes(permission)) {
        sendError(res, 403, 'FORBIDDEN', 'Missing required platform permission')
        return
      }
    }

    next()
  }
