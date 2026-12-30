import { loadEnv } from '../server/env.js'
import { createApiMiddleware } from '../server/handler.js'

loadEnv(process.cwd())

let cachedHandler = null
const getHandler = () => {
  if (!cachedHandler) {
    cachedHandler = createApiMiddleware({ rootDir: process.cwd() })
  }
  return cachedHandler
}

export const createVercelRoute = (pathnameOrResolver) => {
  return async function handler(req, res) {
    const pathnameOverride =
      typeof pathnameOrResolver === 'function' ? pathnameOrResolver(req) : pathnameOrResolver

    if (!pathnameOverride) {
      res.writeHead(404, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      })
      res.end(JSON.stringify({ error: 'File gambar tidak ditemukan.' }))
      return
    }

    await getHandler()(req, res, { pathnameOverride })
  }
}
