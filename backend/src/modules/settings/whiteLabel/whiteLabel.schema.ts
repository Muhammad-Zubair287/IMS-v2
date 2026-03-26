import { z } from 'zod'

const hexColourSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid #RRGGBB hex value')

const httpsUrlSchema = z.string().url().refine((value) => value.startsWith('https://'), {
  message: 'URL must use https://',
})

const domainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^(?=.{1,253}$)(?!-)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/, 'Invalid domain format')

export const patchWhiteLabelSchema = z
  .object({
    isActive: z.boolean().optional(),
    platformName: z.string().trim().min(1).max(50).optional(),
    supportEmail: z.string().trim().email().optional(),
    helpUrl: httpsUrlSchema.optional(),
    logoUrl: z.string().trim().url().optional(),
    logoUrlDark: z.string().trim().url().optional(),
    faviconUrl: z.string().trim().url().optional(),
    primaryColour: hexColourSchema.optional(),
    primaryHoverColour: hexColourSchema.optional(),
    primaryTextOnColour: hexColourSchema.optional(),
    loginBgColour: hexColourSchema.optional(),
    loginBgImageUrl: z.string().trim().url().optional(),
    loginTagline: z.string().trim().max(100).optional(),
    emailHeaderColour: hexColourSchema.optional(),
    emailFooterText: z.string().trim().max(300).optional(),
    emailFromName: z.string().trim().max(100).optional(),
    emailFromAddress: z.string().trim().email().optional(),
    customDomain: domainSchema.optional(),
    hideStockraBranding: z.boolean().optional(),
    hideUpgradePrompts: z.boolean().optional(),
    customCss: z.string().max(50000).optional(),
  })
  .strict()

export type PatchWhiteLabelInput = z.infer<typeof patchWhiteLabelSchema>
