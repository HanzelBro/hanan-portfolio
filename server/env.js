import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const parseEnvLine = (line) => {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith('#')) return null
  const eqIndex = trimmed.indexOf('=')
  if (eqIndex <= 0) return null
  const key = trimmed.slice(0, eqIndex).trim()
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return null
  let value = trimmed.slice(eqIndex + 1).trim()
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1)
  }
  return { key, value }
}

const readEnvFile = (filePath) => {
  const entries = {}
  if (!fs.existsSync(filePath)) return entries
  const content = fs.readFileSync(filePath, 'utf8')
  for (const line of content.split(/\r?\n/)) {
    const parsed = parseEnvLine(line)
    if (parsed) {
      entries[parsed.key] = parsed.value
    }
  }
  return entries
}

export const loadEnv = (rootDir = process.cwd(), targetEnv = process.env) => {
  const fromDotEnv = readEnvFile(path.resolve(rootDir, '.env'))
  const fromDotEnvLocal = readEnvFile(path.resolve(rootDir, '.env.local'))
  const merged = { ...fromDotEnv, ...fromDotEnvLocal }

  for (const [key, value] of Object.entries(merged)) {
    if (targetEnv[key] === undefined) {
      targetEnv[key] = value
    }
  }
  return targetEnv
}

export const isVercelReadOnlyEnv = (env = process.env) => {
  return env.VERCEL === '1' && env.VERCEL_ENV !== 'development'
}

export const resolveDataDir = (rootDir = process.cwd(), env = process.env) => {
  const customDir = env.DATA_DIR?.trim()
  return customDir ? path.resolve(rootDir, customDir) : path.resolve(rootDir, 'data')
}

const deriveDeterministicSecret = (env = process.env) => {
  const passwordMaterial = env.ADMIN_PASSWORD_HASH?.trim() || env.ADMIN_PASSWORD?.trim() || ''
  if (!passwordMaterial) return ''
  const saltMaterial =
    env.VERCEL_PROJECT_ID?.trim() || env.BLOB_READ_WRITE_TOKEN?.trim() || 'portfolio-session'
  return crypto
    .createHash('sha256')
    .update(`portfolio-session-v1:${passwordMaterial}:${saltMaterial}`)
    .digest('hex')
}

export const getOrCreateSessionSecret = (dataDir, env = process.env) => {
  const envSecret = env.SESSION_SECRET?.trim()
  if (envSecret) return envSecret

  if (isVercelReadOnlyEnv(env)) {
    return deriveDeterministicSecret(env)
  }

  const secretPath = path.join(dataDir, '.session-secret')
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim()
      if (existing.length >= 32) return existing
    }
  } catch {
    // Fall through and regenerate or derive
  }

  try {
    fs.mkdirSync(dataDir, { recursive: true })
    const generated = crypto.randomBytes(32).toString('hex')
    fs.writeFileSync(secretPath, `${generated}\n`, { encoding: 'utf8', mode: 0o600 })
    return generated
  } catch {
    return deriveDeterministicSecret(env)
  }
}
