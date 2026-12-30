import fs from 'node:fs'
import path from 'node:path'
import {
  isAdminConfigured,
  getMissingEnvHints,
  verifyPassword,
  createSessionToken,
  getSessionFromHeaders,
  buildSessionCookie,
  createLoginRateLimiter
} from './auth.js'
import { getOrCreateSessionSecret, resolveDataDir } from './env.js'
import {
  DEFAULT_DATA_PATH,
  listBackups,
  readPortfolioData,
  savePortfolioData,
  restoreLatestBackup,
  resolveUploadFile
} from './storage.js'

const MAX_BODY_BYTES = 6 * 1024 * 1024

const extractHostHeader = (req) => {
  const forwarded = req.headers?.['x-forwarded-host']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().toLowerCase()
  }
  return String(req.headers?.host || '').trim().toLowerCase()
}

export const assertSameOrigin = (req) => {
  const method = String(req.method || 'GET').toUpperCase()
  const origin = req.headers?.origin
  const referer = req.headers?.referer
  const expectedHost = extractHostHeader(req)

  if (!origin && !referer) {
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return { ok: true }
    }
    return { ok: true }
  }

  if (!expectedHost) {
    return { ok: false, message: 'Host header tidak valid.' }
  }

  const candidate = origin || referer
  try {
    const parsedHost = new URL(candidate).host.toLowerCase()
    if (parsedHost !== expectedHost) {
      return { ok: false, message: 'Permintaan lintas domain ditolak.' }
    }
    return { ok: true }
  } catch {
    return { ok: false, message: 'Origin header tidak valid.' }
  }
}

const sendJson = (res, status, payload, extraHeaders = {}) => {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  })
  res.end(body)
}

const readJsonBody = (req, maxBytes = MAX_BODY_BYTES) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    let aborted = false

    req.on('data', (chunk) => {
      if (aborted) return
      total += chunk.length
      if (total > maxBytes) {
        aborted = true
        const err = new Error('Ukuran payload melebihi batas maksimal 6 MB.')
        err.status = 413
        reject(err)
        req.resume()
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      if (aborted) return
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch {
        const err = new Error('Format JSON tidak valid.')
        err.status = 400
        reject(err)
      }
    })

    req.on('error', () => {
      if (aborted) return
      const err = new Error('Gagal membaca body permintaan.')
      err.status = 400
      reject(err)
    })
  })

const getClientIp = (req) => {
  const forwarded = req.headers?.['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || 'unknown'
}

export const createApiMiddleware = ({
  rootDir = process.cwd(),
  dataDir,
  env = process.env
} = {}) => {
  const resolvedDataDir = dataDir || resolveDataDir(rootDir, env)
  const defaultJsonPath = DEFAULT_DATA_PATH(rootDir)
  const limiter = createLoginRateLimiter({ maxAttempts: 10, windowMs: 15 * 60 * 1000 })

  const getSecret = () => getOrCreateSessionSecret(resolvedDataDir, env)

  const requireSession = (req, res) => {
    const session = getSessionFromHeaders(req.headers, getSecret())
    if (!session) {
      sendJson(res, 401, { error: 'Sesi admin tidak valid atau sudah berakhir.' })
      return false
    }
    return true
  }

  return async function handleApiRequest(req, res) {
    const urlObj = new URL(req.url || '/', 'http://localhost')
    const pathname = urlObj.pathname
    const method = String(req.method || 'GET').toUpperCase()

    // Uploaded images
    if (pathname.startsWith('/uploads/')) {
      if (method !== 'GET' && method !== 'HEAD') {
        sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
        return true
      }
      const rawName = decodeURIComponent(pathname.slice('/uploads/'.length))
      const resolved = resolveUploadFile(resolvedDataDir, rawName)
      if (!resolved) {
        sendJson(res, 404, { error: 'File gambar tidak ditemukan.' })
        return true
      }
      const stat = fs.statSync(resolved.filePath)
      res.writeHead(200, {
        'Content-Type': resolved.contentType,
        'Content-Length': stat.size,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      })
      if (method === 'HEAD') {
        res.end()
        return true
      }
      fs.createReadStream(resolved.filePath).pipe(res)
      return true
    }

    if (!pathname.startsWith('/api/')) {
      return false
    }

    try {
      // Public live portfolio data endpoint
      if (pathname === '/api/portfolio') {
        if (method !== 'GET') {
          sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
          return true
        }
        const { data, updatedAt, source } = readPortfolioData(resolvedDataDir, defaultJsonPath)
        sendJson(res, 200, { data, updatedAt, source })
        return true
      }

      // Auth endpoint
      if (pathname === '/api/admin/auth') {
        if (method === 'GET') {
          const configured = isAdminConfigured(env)
          const secret = configured ? getSecret() : ''
          const session = configured ? getSessionFromHeaders(req.headers, secret) : null
          sendJson(res, 200, {
            authenticated: Boolean(session),
            configured,
            missing: getMissingEnvHints(env),
            backupsCount: listBackups(resolvedDataDir).length
          })
          return true
        }

        if (method === 'POST') {
          const originCheck = assertSameOrigin(req)
          if (!originCheck.ok) {
            sendJson(res, 403, { error: originCheck.message })
            return true
          }
          if (!isAdminConfigured(env)) {
            sendJson(res, 503, {
              error: 'ADMIN_PASSWORD belum diatur di file .env atau environment server.',
              missing: getMissingEnvHints(env)
            })
            return true
          }

          const clientIp = getClientIp(req)
          const limit = limiter.check(clientIp)
          if (!limit.allowed) {
            sendJson(
              res,
              429,
              {
                error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(limit.retryAfterSec / 60)} menit.`
              },
              { 'Retry-After': String(limit.retryAfterSec) }
            )
            return true
          }

          const body = await readJsonBody(req, 64 * 1024)
          const result = verifyPassword(body?.password, env)
          if (result.misconfigured) {
            sendJson(res, 503, { error: 'Format ADMIN_PASSWORD_HASH tidak valid.' })
            return true
          }
          if (!result.ok) {
            limiter.recordFailure(clientIp)
            sendJson(res, 401, { error: 'Passphrase admin salah.' })
            return true
          }

          limiter.reset(clientIp)
          const token = createSessionToken(getSecret())
          const cookie = buildSessionCookie(token, req, false)
          sendJson(res, 200, { authenticated: true }, { 'Set-Cookie': cookie })
          return true
        }

        if (method === 'DELETE') {
          const originCheck = assertSameOrigin(req)
          if (!originCheck.ok) {
            sendJson(res, 403, { error: originCheck.message })
            return true
          }
          const cookie = buildSessionCookie('', req, true)
          sendJson(res, 200, { authenticated: false }, { 'Set-Cookie': cookie })
          return true
        }

        sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
        return true
      }

      // Admin content read/save endpoint
      if (pathname === '/api/admin/content') {
        if (method === 'GET') {
          if (!requireSession(req, res)) return true
          const payload = readPortfolioData(resolvedDataDir, defaultJsonPath)
          sendJson(res, 200, payload)
          return true
        }

        if (method === 'PUT' || method === 'POST') {
          const originCheck = assertSameOrigin(req)
          if (!originCheck.ok) {
            sendJson(res, 403, { error: originCheck.message })
            return true
          }
          if (!requireSession(req, res)) return true

          const body = await readJsonBody(req, MAX_BODY_BYTES)
          const saved = savePortfolioData({
            dataDir: resolvedDataDir,
            defaultJsonPath,
            data: body?.data,
            images: body?.images ?? []
          })
          sendJson(res, 200, saved)
          return true
        }

        sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
        return true
      }

      // Restore latest backup endpoint
      if (pathname === '/api/admin/restore') {
        if (method !== 'POST') {
          sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
          return true
        }
        const originCheck = assertSameOrigin(req)
        if (!originCheck.ok) {
          sendJson(res, 403, { error: originCheck.message })
          return true
        }
        if (!requireSession(req, res)) return true

        const restored = restoreLatestBackup({ dataDir: resolvedDataDir })
        sendJson(res, 200, restored)
        return true
      }

      sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' })
      return true
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 500
      const payload = { error: err?.message || 'Terjadi kesalahan pada server.' }
      if (Array.isArray(err?.errors)) {
        payload.errors = err.errors
      }
      sendJson(res, status, payload)
      return true
    }
  }
}
