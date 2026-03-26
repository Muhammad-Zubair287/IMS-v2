import type Bull from 'bull'
import { ForecastJobRepository, ProductForecastRepository } from '@/repositories'
import { ProductRepository } from '@/modules/products/product.repository'
import { TransactionRepository } from '@/modules/transactions/transaction.repository'
import { emitForecastEvent } from '@/socket/socketServer'

interface ForecastJobData {
  tenantId: string
  forecastJobId: string
  horizonDays: 30 | 60 | 90
  triggeredBy: string
  productIds?: string[]
  forceRegenerate?: boolean
}

type ForecastPoint = {
  day: number
  date: Date
  point: number
  lowerBound: number
  upperBound: number
}

const productRepository = new ProductRepository()
const transactionRepository = new TransactionRepository()
const forecastJobRepository = new ForecastJobRepository()
const productForecastRepository = new ProductForecastRepository()

export function initForecastWorker(queue: Bull.Queue): void {
  queue.process('forecast:generate', 1, async (job: Bull.Job<ForecastJobData>) => {
    await runForecastGeneration(job.data)
  })

  queue.on('failed', async (job, err) => {
    const data = job?.data as ForecastJobData | undefined
    if (!data?.tenantId || !data.forecastJobId) return
    await forecastJobRepository.markFailed(data.tenantId, data.forecastJobId)
    console.error(`[ForecastWorker] Job ${job.id} failed:`, err.message)
  })
}

async function runForecastGeneration(data: ForecastJobData): Promise<void> {
  await forecastJobRepository.markInProgress(data.tenantId, data.forecastJobId)
  emitForecastEvent(data.tenantId, 'forecast:job_status', {
    jobId: data.forecastJobId,
    status: 'in_progress',
    horizonDays: data.horizonDays,
    triggeredBy: data.triggeredBy,
  })

  const candidateProducts = await resolveProducts(data)
  const totalProducts = candidateProducts.length

  await forecastJobRepository.updateById(data.tenantId, data.forecastJobId, {
    $set: { totalProducts },
  })

  let processedCount = 0
  let failedCount = 0
  let skippedCount = 0
  let totalMape = 0
  let totalTrainingPoints = 0

  for (const product of candidateProducts) {
    const productId = String(product._id)

    try {
      if (!data.forceRegenerate) {
        const existing = await productForecastRepository.getForecast(
          data.tenantId,
          productId,
          data.horizonDays,
        )
        if (existing?.status === 'valid' && existing.nextRegenDate > new Date()) {
          skippedCount += 1
          await forecastJobRepository.updateProgress(
            data.tenantId,
            data.forecastJobId,
            processedCount,
            failedCount,
            skippedCount,
          )
          continue
        }
      }

      const transactions = await transactionRepository.find(
        data.tenantId,
        { productId, status: 'completed' },
        { sort: { createdAt: -1 }, limit: 180 },
        { quantity: 1, createdAt: 1 },
      )

      if (transactions.length < 30) {
        await upsertInsufficientDataForecast(data, productId, transactions.length)
        skippedCount += 1
      } else {
        const forecast = generateSimpleForecast(transactions.map((tx) => tx.quantity), data.horizonDays)
        const metrics = computeQualityMetrics(transactions.map((tx) => tx.quantity), forecast)

        const existing = await productForecastRepository.getForecast(
          data.tenantId,
          productId,
          data.horizonDays,
        )

        const updatePayload = {
          productId,
          horizonDays: data.horizonDays,
          status: 'valid',
          modelType: 'SIMPLE',
          forecast,
          mape: metrics.mape,
          rmse: metrics.rmse,
          mae: metrics.mae,
          trainingDataPoints: transactions.length,
          forecastStartDate: forecast[0].date,
          trainingStartDate: transactions[transactions.length - 1].createdAt,
          trainingEndDate: transactions[0].createdAt,
          generatedBy: data.triggeredBy === 'system' ? 'system' : 'manual',
          generatedAt: new Date(),
          nextRegenDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          errorCode: undefined,
          errorMessage: undefined,
        }

        if (existing) {
          await productForecastRepository.updateForecast(
            data.tenantId,
            String(existing._id),
            updatePayload,
          )
        } else {
          await productForecastRepository.createForecast(data.tenantId, productId, updatePayload)
        }

        processedCount += 1
        totalMape += metrics.mape
        totalTrainingPoints += transactions.length
      }
    } catch (error) {
      failedCount += 1
      await forecastJobRepository.recordError(
        data.tenantId,
        data.forecastJobId,
        productId,
        'FORECAST_GENERATION_FAILED',
        error instanceof Error ? error.message : 'Unknown forecast error',
      )
    }

    await forecastJobRepository.updateProgress(
      data.tenantId,
      data.forecastJobId,
      processedCount,
      failedCount,
      skippedCount,
    )

    emitForecastEvent(data.tenantId, 'forecast:job_status', {
      jobId: data.forecastJobId,
      status: 'in_progress',
      processedCount,
      failedCount,
      skippedCount,
      totalProducts,
    })
  }

  const status = failedCount > 0 && processedCount > 0 ? 'partial' : failedCount > 0 ? 'failed' : 'completed'

  if (status === 'failed') {
    await forecastJobRepository.markFailed(data.tenantId, data.forecastJobId)
    emitForecastEvent(data.tenantId, 'forecast:job_status', {
      jobId: data.forecastJobId,
      status: 'failed',
      processedCount,
      failedCount,
      skippedCount,
      totalProducts,
    })
    return
  }

  await forecastJobRepository.markCompleted(data.tenantId, data.forecastJobId, status, {
    averageMape: processedCount > 0 ? totalMape / processedCount : undefined,
    totalTrainingPoints,
    averageDataPoints: processedCount > 0 ? totalTrainingPoints / processedCount : undefined,
  })

  emitForecastEvent(data.tenantId, 'forecast:job_status', {
    jobId: data.forecastJobId,
    status,
    processedCount,
    failedCount,
    skippedCount,
    totalProducts,
  })
}

async function resolveProducts(data: ForecastJobData) {
  if (data.productIds?.length) {
    const products = [] as Array<{ _id: unknown }>
    for (const productId of data.productIds) {
      const product = await productRepository.findById(data.tenantId, productId, { _id: 1 })
      if (product) products.push({ _id: product._id })
    }
    return products
  }

  let cursor: string | undefined
  const results: Array<{ _id: unknown }> = []

  do {
    const page = await productRepository.listWithCursor(data.tenantId, {
      cursor,
      limit: 200,
      sort: '_id',
      order: 'desc',
    })

    results.push(...page.products.map((p) => ({ _id: p._id })))
    cursor = page.nextCursor
  } while (cursor)

  return results
}

async function upsertInsufficientDataForecast(
  data: ForecastJobData,
  productId: string,
  availablePoints: number,
): Promise<void> {
  const existing = await productForecastRepository.getForecast(data.tenantId, productId, data.horizonDays)

  const updatePayload = {
    status: 'insufficient_data',
    modelType: 'SIMPLE',
    forecast: [] as ForecastPoint[],
    mape: 0,
    rmse: 0,
    mae: 0,
    trainingDataPoints: availablePoints,
    forecastStartDate: new Date(),
    trainingStartDate: new Date(),
    trainingEndDate: new Date(),
    generatedBy: data.triggeredBy === 'system' ? 'system' : 'manual',
    generatedAt: new Date(),
    nextRegenDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    errorCode: 'INSUFFICIENT_DATA',
    errorMessage: `Need at least 30 data points. Found ${availablePoints}.`,
  }

  if (existing) {
    await productForecastRepository.updateForecast(data.tenantId, String(existing._id), updatePayload)
    return
  }

  await productForecastRepository.createForecast(data.tenantId, productId, {
    productId,
    horizonDays: data.horizonDays,
    ...updatePayload,
  })
}

function generateSimpleForecast(values: number[], horizonDays: number): ForecastPoint[] {
  const recent = values.slice(0, Math.min(values.length, 30))
  const baseline = recent.reduce((sum, current) => sum + current, 0) / Math.max(recent.length, 1)
  const variance = computeStdDev(recent)

  const points: ForecastPoint[] = []
  const start = new Date()

  for (let day = 0; day < horizonDays; day += 1) {
    const date = new Date(start.getTime() + day * 24 * 60 * 60 * 1000)
    const point = Math.max(0, Math.round(baseline))
    const spread = Math.max(1, Math.round(1.96 * variance))

    points.push({
      day,
      date,
      point,
      lowerBound: Math.max(0, point - spread),
      upperBound: point + spread,
    })
  }

  return points
}

function computeQualityMetrics(history: number[], forecast: ForecastPoint[]) {
  const sample = history.slice(0, Math.min(history.length, 14))
  const predicted = forecast.slice(0, sample.length).map((f) => f.point)

  let absErrorSum = 0
  let sqErrorSum = 0
  let pctErrorSum = 0

  for (let i = 0; i < sample.length; i += 1) {
    const actual = sample[i]
    const pred = predicted[i] ?? predicted[predicted.length - 1] ?? 0
    const err = actual - pred

    absErrorSum += Math.abs(err)
    sqErrorSum += err * err
    pctErrorSum += actual !== 0 ? Math.abs(err / actual) * 100 : 0
  }

  const n = Math.max(sample.length, 1)
  return {
    mae: absErrorSum / n,
    rmse: Math.sqrt(sqErrorSum / n),
    mape: pctErrorSum / n,
  }
}

function computeStdDev(values: number[]): number {
  if (values.length < 2) return 1
  const mean = values.reduce((sum, n) => sum + n, 0) / values.length
  const variance = values.reduce((sum, n) => sum + (n - mean) ** 2, 0) / values.length
  return Math.sqrt(variance)
}
