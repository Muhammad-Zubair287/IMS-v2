import { Router } from 'express'
import type { Request, Response } from 'express'
import { asyncHandler } from '@/utils/asyncHandler'
import { whiteLabelService } from './whiteLabel.service'

const router = Router()

router.get(
  '/theme.css',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantSlugHeader = req.headers['x-tenant-slug']
    const tenantSlug = Array.isArray(tenantSlugHeader) ? tenantSlugHeader[0] : tenantSlugHeader

    const hostHeader = req.headers.host
    const css = await whiteLabelService.getThemeCss(tenantSlug, hostHeader)

    res.setHeader('Content-Type', 'text/css; charset=utf-8')
    res.send(css)
  }),
)

export { router as whiteLabelPublicRouter }
