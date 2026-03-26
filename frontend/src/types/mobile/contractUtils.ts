import type { MobileDeltaPayload, MobileMutationQueueItem } from './index'

export function mergeDeltaIds(currentIds: string[], delta: Pick<MobileDeltaPayload, 'createdIds' | 'updatedIds' | 'deletedIds'>): string[] {
  const set = new Set(currentIds)

  for (const id of delta.createdIds) set.add(id)
  for (const id of delta.updatedIds) set.add(id)
  for (const id of delta.deletedIds) set.delete(id)

  return Array.from(set)
}

export function dedupeMutationQueue(items: MobileMutationQueueItem[]): MobileMutationQueueItem[] {
  const seen = new Set<string>()
  const ordered: MobileMutationQueueItem[] = []

  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i]
    if (seen.has(item.idempotencyKey)) continue
    seen.add(item.idempotencyKey)
    ordered.push(item)
  }

  return ordered.reverse()
}

export function shouldReuseEtagCache(statusCode: number): boolean {
  return statusCode === 304
}
