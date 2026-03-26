/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from 'express'
import type { Role } from '@/constants'
import { ROLES } from '@/constants'
import { sendError } from '@/utils/apiResponse'

/**
 * Role-based authorization middleware.
 * Must run after authenticate().
 */
export const authorize =
  (allowedRoles: Role[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const userRole = req.user?.role as Role | undefined
    if (userRole === ROLES.OWNER) {
      next()
      return
    }

    if (!userRole || !allowedRoles.includes(userRole)) {
      sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action')
      return
    }
    next()
  }
