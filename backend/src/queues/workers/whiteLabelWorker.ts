import Bull from 'bull'
import dns from 'dns/promises'
import { whiteLabelRepository } from '@/modules/settings/whiteLabel/whiteLabel.repository'

type WhiteLabelDomainCheckJob = {
  tenantId: string
  customDomain?: string
}

type WhiteLabelEmailVerifyJob = {
  tenantId: string
  emailFromAddress: string
}

async function handleDomainCheck(jobData: WhiteLabelDomainCheckJob): Promise<void> {
  if (!jobData.customDomain) {
    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      customDomainStatus: 'not_configured',
      customDomainTlsArn: null,
    })
    return
  }

  try {
    const records = await dns.resolveCname(jobData.customDomain)
    const pointsToCloudfront = records.some((entry) => entry.endsWith('.cloudfront.net'))

    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      customDomainStatus: pointsToCloudfront ? 'active' : 'pending',
      customDomainTlsArn: pointsToCloudfront ? `pending-acm:${jobData.customDomain}` : null,
    })
  } catch {
    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      customDomainStatus: 'error',
      customDomainTlsArn: null,
    })
  }
}

async function handleEmailDomainVerify(jobData: WhiteLabelEmailVerifyJob): Promise<void> {
  const domain = jobData.emailFromAddress.split('@')[1]?.toLowerCase()
  const now = new Date()

  if (!domain) {
    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      emailDomainStatus: 'error',
      emailDomainLastCheckedAt: now,
    })
    return
  }

  try {
    const txtRecords = await dns.resolveTxt(domain)
    const flattened = txtRecords.flat().join(' ').toLowerCase()

    const likelyConfigured = flattened.includes('v=spf1') || flattened.includes('sendgrid')

    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      emailDomainStatus: likelyConfigured ? 'verified' : 'error',
      emailDomainLastCheckedAt: now,
    })
  } catch {
    await whiteLabelRepository.updateWhiteLabelStatusFields(jobData.tenantId, {
      emailDomainStatus: 'error',
      emailDomainLastCheckedAt: now,
    })
  }
}

export function initWhiteLabelWorker(queue: Bull.Queue): void {
  queue.process('white-label-domain-check', async (job: Bull.Job<WhiteLabelDomainCheckJob>) => {
    await handleDomainCheck(job.data)
  })

  queue.process('white-label-email-domain-verify', async (job: Bull.Job<WhiteLabelEmailVerifyJob>) => {
    await handleEmailDomainVerify(job.data)
  })
}
