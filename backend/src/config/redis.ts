import Redis from 'ioredis'

let redisClient: Redis

export async function connectRedis(): Promise<void> {
  const url = process.env.REDIS_URL ?? 'redis://localhost:6379'
  redisClient = new Redis(url, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: true,
  })

  redisClient.on('connect', () => console.log('[Redis] Connected'))
  // Suppress repeated error noise in dev when Redis is unavailable
  redisClient.on('error', () => {})

  try {
    await redisClient.connect()
    await redisClient.ping()
    console.log('[Redis] Ready')
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Redis] Unavailable — running without Redis (token blacklisting disabled)')
      // Stop reconnection attempts since we know Redis isn't running
      redisClient.disconnect()
    } else {
      throw err
    }
  }
}

export function getRedisClient(): Redis {
  if (!redisClient) throw new Error('Redis client not initialized')
  return redisClient
}
