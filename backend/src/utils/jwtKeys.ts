import fs from 'fs'

function normalizePem(value: string): string {
  return value.includes('\\n') ? value.replace(/\\n/g, '\n') : value
}

export function getJwtPrivateKey(): string {
  const inlineKey = process.env.JWT_PRIVATE_KEY
  if (inlineKey) {
    return normalizePem(inlineKey)
  }

  const keyPath = process.env.JWT_PRIVATE_KEY_PATH
  if (!keyPath) {
    throw new Error('JWT_PRIVATE_KEY or JWT_PRIVATE_KEY_PATH not configured')
  }

  return fs.readFileSync(keyPath, 'utf8')
}

export function getJwtPublicKey(): string {
  const inlineKey = process.env.JWT_PUBLIC_KEY
  if (inlineKey) {
    return normalizePem(inlineKey)
  }

  const keyPath = process.env.JWT_PUBLIC_KEY_PATH
  if (!keyPath) {
    throw new Error('JWT_PUBLIC_KEY or JWT_PUBLIC_KEY_PATH not configured')
  }

  return fs.readFileSync(keyPath, 'utf8')
}
