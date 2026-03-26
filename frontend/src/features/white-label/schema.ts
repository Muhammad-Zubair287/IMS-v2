import { z } from 'zod'

const hexColourRegex = /^#([A-Fa-f0-9]{6})$/
const domainRegex = /^(?!-)(?:[a-zA-Z0-9-]{1,63}\.)+[a-zA-Z]{2,}$/
const forbiddenPlatformNameRegex = /stockra/i

const httpsUrlSchema = z
  .string()
  .url('Must be a valid URL')
  .refine((value) => value.startsWith('https://'), 'Must be an HTTPS URL')

export const whiteLabelSchema = z.object({
  platformName: z
    .string()
    .max(50)
    .refine((value) => !forbiddenPlatformNameRegex.test(value), 'Platform name must not contain Stockra')
    .optional(),
  supportEmail: z.string().email().optional().or(z.literal('')),
  helpUrl: httpsUrlSchema.optional().or(z.literal('')),
  logoUrl: httpsUrlSchema.optional().or(z.literal('')),
  logoUrlDark: httpsUrlSchema.optional().or(z.literal('')),
  faviconUrl: httpsUrlSchema.optional().or(z.literal('')),
  primaryColour: z.string().regex(hexColourRegex, 'Must be a valid hex color').optional().or(z.literal('')),
  primaryHoverColour: z.string().regex(hexColourRegex, 'Must be a valid hex color').optional().or(z.literal('')),
  primaryTextOnColour: z.string().regex(hexColourRegex, 'Must be a valid hex color').optional().or(z.literal('')),
  loginBgColour: z.string().regex(hexColourRegex, 'Must be a valid hex color').optional().or(z.literal('')),
  loginBgImageUrl: httpsUrlSchema.optional().or(z.literal('')),
  loginTagline: z.string().max(100).optional(),
  emailHeaderColour: z.string().regex(hexColourRegex, 'Must be a valid hex color').optional().or(z.literal('')),
  emailFooterText: z.string().max(300).optional(),
  emailFromName: z.string().max(100).optional(),
  emailFromAddress: z.string().email().optional().or(z.literal('')),
  customDomain: z.string().regex(domainRegex, 'Must be a valid domain').optional().or(z.literal('')),
  hideStockraBranding: z.boolean().optional().default(false),
  hideUpgradePrompts: z.boolean().optional().default(false),
  customCss: z.string().max(50000).optional(),
})

export type WhiteLabelFormValues = z.input<typeof whiteLabelSchema>
