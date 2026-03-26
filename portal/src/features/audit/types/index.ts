export interface AuditLogItem {
  _id: string
  action: string
  targetType: string
  actorName?: string
  createdAt: string
}
