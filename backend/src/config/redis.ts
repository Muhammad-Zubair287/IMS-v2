import Redis from 'ioredis'

let redisClient: Redis

export async function connectRedis(): Promise<void> {
  const url = process.env.REDIS_URL ?? 'redis://localhost:6379'
  redisClient = new Redis(url, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
  })

  redisClient.on('connect', () => console.log('[Redis] Connected'))
  redisClient.on('error', (err) => console.error('[Redis] Error:', err))

  await redisClient.ping()
}

export function getRedisClient(): Redis {
  if (!redisClient) throw new Error('Redis client not initialized')
  return redisClient
}
