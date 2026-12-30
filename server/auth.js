import crypto from 'node:crypto'

export const SESSION_COOKIE_NAME = 'portfolio_admin_session'
export const SESSION_TTL_SECONDS = 43200 // 12 hours

const sha256Buffer = (value) => crypto.createHash('sha256').update(String(value)).digest()

const timingSafeEqualHex = (aHex, bHex) => {
  if (typeof aHex !== 'string' || typeof bHex !== 'string') return false
  if (aHex.length !== bHex.length || aHex.length === 0 || aHex.length % 2 !== 0) return false
  try {
    const a = Buffer.from(aHex, 'hex')
    const b = Buffer.from(bHex, 'hex')
    if (a.length !== b.length) return false
    return crypto.timingSafeEqual(a, b)
  } catch {
    return false
  }
}

const base64UrlEncode = (value) => Buffer.from(value).toString('base64url')
const base64UrlDecode = (value) => Buffer.from(value, 'base64url').toString('utf8')

export const isAdminConfigured = (env = process.env) => {
  return Boolean(env.ADMIN_PASSWORD_HASH?.trim() || env.ADMIN_PASSWORD?.trim())
}

export const getMissingEnvHints = (env = process.env) => {
  return isAdminConfigured(env) ? [] : ['ADMIN_PASSWORD']
}

export const verifyPassword = (inputPassword, env = process.env) => {
  const passwordHash = env.ADMIN_PASSWORD_HASH?.trim()
  const plainPassword = env.ADMIN_PASSWORD?.trim()

  if (!passwordHash && !plainPassword) {
    return { ok: false, misconfigured: true }
  }

  if (typeof inputPassword !== 'string' || inputPassword.length === 0) {
    return { ok: false, misconfigured: false }
  }

  if (passwordHash) {
    if (passwordHash.startsWith('scrypt:')) {
      const parts = passwordHash.split(':')
      if (parts.length !== 3) {
        return { ok: false, misconfigured: true }
      }
      const [, saltHex, expectedHex] = parts
      try {
        const salt = Buffer.from(saltHex, 'hex')
        const derived = crypto.scryptSync(inputPassword, salt, 64)
        const expected = Buffer.from(expectedHex, 'hex')
        if (derived.length !== expected.length) {
          return { ok: false, misconfigured: false }
        }
        return { ok: crypto.timingSafeEqual(derived, expected), misconfigured: false }
      } catch {
        return { ok: false, misconfigured: true }
      }
    }

    if (passwordHash.startsWith('sha256:')) {
      const expectedHex = passwordHash.slice('sha256:'.length).trim().toLowerCase()
      const actualHex = sha256Buffer(inputPassword).toString('hex')
      return { ok: timingSafeEqualHex(actualHex, expectedHex), misconfigured: false }
    }

    return { ok: false, misconfigured: true }
  }

  const actualDigest = sha256Buffer(inputPassword)
  const expectedDigest = sha256Buffer(plainPassword)
  return { ok: crypto.timingSafeEqual(actualDigest, expectedDigest), misconfigured: false }
}

const signPayload = (encodedPayload, secret) => {
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url')
}

export const createSessionToken = (secret, nowMs = Date.now()) => {
  if (!secret || typeof secret !== 'string') {
    throw new Error('SESSION_SECRET wajib dikonfigurasi.')
  }
  const iat = Math.floor(nowMs / 1000)
  const exp = iat + SESSION_TTL_SECONDS
  const payload = base64UrlEncode(JSON.stringify({ sub: 'admin', iat, exp }))
  const signature = signPayload(payload, secret)
  return `${payload}.${signature}`
}

export const verifySessionToken = (token, secret, nowMs = Date.now()) => {
  if (!token || typeof token !== 'string' || !secret || typeof secret !== 'string') {
    return null
  }
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, providedSig] = parts
  if (!payload || !providedSig) return null

  const expectedSig = signPayload(payload, secret)
  const a = Buffer.from(providedSig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload))
    const nowSec = Math.floor(nowMs / 1000)
    if (parsed?.sub !== 'admin' || typeof parsed.exp !== 'number' || parsed.exp <= nowSec) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export const parseCookieHeader = (cookieHeader = '') => {
  const cookies = {}
  if (!cookieHeader) return cookies
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (!key) continue
    try {
      cookies[key] = decodeURIComponent(val)
    } catch {
      cookies[key] = val
    }
  }
  return cookies
}

export const getSessionFromHeaders = (headers = {}, secret = '') => {
  if (!secret) return null
  const cookieHeader =
    typeof headers.get === 'function' ? headers.get('cookie') || '' : headers.cookie || ''
  const cookies = parseCookieHeader(cookieHeader)
  const token = cookies[SESSION_COOKIE_NAME]
  if (!token) return null
  return verifySessionToken(token, secret)
}

export const buildSessionCookie = (token, req, clear = false) => {
  let isHttps = false
  const forwardedProto = req?.headers?.['x-forwarded-proto']
  if (typeof forwardedProto === 'string') {
    isHttps = forwardedProto.split(',')[0].trim().toLowerCase() === 'https'
  } else if (req?.socket?.encrypted) {
    isHttps = true
  }

  const attributes = [
    `${SESSION_COOKIE_NAME}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${clear ? 0 : SESSION_TTL_SECONDS}`
  ]
  if (isHttps) {
    attributes.push('Secure')
  }
  return attributes.join('; ')
}

export const createLoginRateLimiter = ({
  maxAttempts = 10,
  windowMs = 15 * 60 * 1000
} = {}) => {
  const attempts = new Map()

  const prune = (now) => {
    for (const [key, entry] of attempts.entries()) {
      if (now >= entry.resetAt) {
        attempts.delete(key)
      }
    }
  }

  const check = (ip, now = Date.now()) => {
    prune(now)
    const entry = attempts.get(ip)
    if (!entry) {
      return { allowed: true, remaining: maxAttempts, retryAfterSec: 0 }
    }
    if (entry.count >= maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      }
    }
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - entry.count),
      retryAfterSec: 0
    }
  }

  const recordFailure = (ip, now = Date.now()) => {
    prune(now)
    const existing = attempts.get(ip)
    if (!existing || now >= existing.resetAt) {
      attempts.set(ip, { count: 1, resetAt: now + windowMs })
      return
    }
    existing.count += 1
  }

  const reset = (ip) => {
    attempts.delete(ip)
  }

  return { check, recordFailure, reset }
}
