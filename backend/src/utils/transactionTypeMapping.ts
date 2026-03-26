/**
 * Transaction Type Mapping Utilities
 * 
 * Provides canonical transaction type mapping to support legacy client formats.
 * All transaction types are normalized to canonical enum values for consistent
 * storage, reporting, and business logic.
 *
 * Reference: TRANSACTION_TYPE_MAPPING.md in project root
 */

import { TRANSACTION_TYPES } from '@/constants'
import { ValidationError } from './errors'

export type TransactionType = typeof TRANSACTION_TYPES[keyof typeof TRANSACTION_TYPES]

/**
 * Maps variant client formats to internal canonical enum.
 * Supports:
 * - Canonical forms: STOCK_IN, STOCK_OUT, etc.
 * - Variant spellings: stock_in, stockIn, STOCK_IN, etc.
 * - Legacy aliases: incoming, receipt, move, correction, etc.
 *
 * References:
 * - Client sends: "stockIn", "stock_in", "incoming", etc.
 * - Service stores: TRANSACTION_TYPES.STOCK_IN
 * - Reports use: TRANSACTION_TYPES.STOCK_IN
 */
const LEGACY_TYPE_MAP: Record<string, TransactionType> = {
  // Canonical forms (pass-through)
  'STOCK_IN': TRANSACTION_TYPES.STOCK_IN,
  'STOCK_OUT': TRANSACTION_TYPES.STOCK_OUT,
  'TRANSFER': TRANSACTION_TYPES.TRANSFER,
  'ADJUSTMENT': TRANSACTION_TYPES.ADJUSTMENT,
  'RETURN_IN': TRANSACTION_TYPES.RETURN_IN,
  'RETURN_OUT': TRANSACTION_TYPES.RETURN_OUT,
  'DAMAGED': TRANSACTION_TYPES.DAMAGED,
  'PRODUCTION': TRANSACTION_TYPES.PRODUCTION,
  'IOT_AUTO': TRANSACTION_TYPES.IOT_AUTO,

  // Variant spellings (snake_case → UPPER_CASE)
  'stock_in': TRANSACTION_TYPES.STOCK_IN,
  'stockIn': TRANSACTION_TYPES.STOCK_IN,
  'stock_out': TRANSACTION_TYPES.STOCK_OUT,
  'stockOut': TRANSACTION_TYPES.STOCK_OUT,
  'transfer': TRANSACTION_TYPES.TRANSFER,
  'adjustment': TRANSACTION_TYPES.ADJUSTMENT,
  'return_in': TRANSACTION_TYPES.RETURN_IN,
  'returnIn': TRANSACTION_TYPES.RETURN_IN,
  'return_out': TRANSACTION_TYPES.RETURN_OUT,
  'returnOut': TRANSACTION_TYPES.RETURN_OUT,
  'damaged': TRANSACTION_TYPES.DAMAGED,
  'production': TRANSACTION_TYPES.PRODUCTION,
  'iot_auto': TRANSACTION_TYPES.IOT_AUTO,

  // Legacy/informal aliases
  'incoming': TRANSACTION_TYPES.STOCK_IN,
  'receipt': TRANSACTION_TYPES.STOCK_IN,
  'received': TRANSACTION_TYPES.STOCK_IN,
  'inbound': TRANSACTION_TYPES.STOCK_IN,

  'outgoing': TRANSACTION_TYPES.STOCK_OUT,
  'shipment': TRANSACTION_TYPES.STOCK_OUT,
  'shipped': TRANSACTION_TYPES.STOCK_OUT,
  'outbound': TRANSACTION_TYPES.STOCK_OUT,
  'sale': TRANSACTION_TYPES.STOCK_OUT,

  'move': TRANSACTION_TYPES.TRANSFER,
  'inter_warehouse': TRANSACTION_TYPES.TRANSFER,
  'warehouse_transfer': TRANSACTION_TYPES.TRANSFER,

  'correction': TRANSACTION_TYPES.ADJUSTMENT,
  'stocktake_adjustment': TRANSACTION_TYPES.ADJUSTMENT,
  'discrepancy': TRANSACTION_TYPES.ADJUSTMENT,
  'stock_count': TRANSACTION_TYPES.ADJUSTMENT,

  'damage': TRANSACTION_TYPES.DAMAGED,
  'scrap': TRANSACTION_TYPES.DAMAGED,
  'write_off': TRANSACTION_TYPES.DAMAGED,
  'damaged_goods': TRANSACTION_TYPES.DAMAGED,

  'return': TRANSACTION_TYPES.RETURN_IN,
  'rma': TRANSACTION_TYPES.RETURN_IN,
  'customer_return': TRANSACTION_TYPES.RETURN_IN,

  'iot': TRANSACTION_TYPES.IOT_AUTO,
  'sensor': TRANSACTION_TYPES.IOT_AUTO,
  'auto': TRANSACTION_TYPES.IOT_AUTO,
}

/**
 * Get all canonical transaction types as an array.
 * Useful for validation and documentation.
 */
export function getCanonicalTransactionTypes(): TransactionType[] {
  return Object.values(TRANSACTION_TYPES)
}

/**
 * Check if a value is a valid canonical transaction type.
 */
export function isCanonicalType(type: any): type is TransactionType {
  return Object.values(TRANSACTION_TYPES).includes(type)
}

/**
 * Normalize client-provided transaction type to canonical enum.
 * Supports case-insensitive matching and legacy aliases.
 *
 * @param clientType - Transaction type string from client
 * @returns Canonical TRANSACTION_TYPE enum value
 * @throws ValidationError if clientType cannot be mapped
 *
 * @example
 * normalizeTransactionType('stock_in') // → 'STOCK_IN'
 * normalizeTransactionType('INCOMING') // → 'STOCK_IN'
 * normalizeTransactionType('receipt') // → 'STOCK_IN'
 * normalizeTransactionType('invalid') // → throws ValidationError
 */
export function normalizeTransactionType(clientType: string): TransactionType {
  if (!clientType || typeof clientType !== 'string') {
    throw new ValidationError('Transaction type must be a non-empty string')
  }

  // Try exact match first (case-sensitive)
  if (clientType in LEGACY_TYPE_MAP) {
    return LEGACY_TYPE_MAP[clientType]
  }

  // Try case-insensitive match
  const upperType = clientType.toUpperCase()
  if (upperType in LEGACY_TYPE_MAP) {
    return LEGACY_TYPE_MAP[upperType]
  }

  // Try lowercase match
  const lowerType = clientType.toLowerCase()
  if (lowerType in LEGACY_TYPE_MAP) {
    return LEGACY_TYPE_MAP[lowerType]
  }

  // Not found — throw error
  const validTypes = Object.values(TRANSACTION_TYPES).join(', ')
  throw new ValidationError(
    `Unknown transaction type: "${clientType}". Valid types are: ${validTypes}`
  )
}

/**
 * Get list of all supported type aliases for documentation/help.
 * Returns mapping of alias → canonical type.
 */
export function getTypeAliasMap(): Record<string, TransactionType> {
  return { ...LEGACY_TYPE_MAP }
}

/**
 * Get all aliases that map to a specific canonical type.
 * Useful for reverse lookups and documentation.
 */
export function getAliasesForType(canonicalType: TransactionType): string[] {
  return Object.entries(LEGACY_TYPE_MAP)
    .filter(([, value]) => value === canonicalType)
    .map(([key]) => key)
}
