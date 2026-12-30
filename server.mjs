import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv, resolveDataDir } from './server/env.js'
import { createApiMiddleware } from './server/handler.js'
import { createStorage } from './server/storage.js'

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url))
loadEnv(ROOT_DIR)

const DATA_DIR = resolveDataDir(ROOT_DIR)
const DIST_DIR = path.resolve(ROOT_DIR, 'dist')
const PORT = Number(process.env.PORT) || 3000
const HOST = process.env.HOST || '0.0.0.0'
const storage = createStorage({ rootDir: ROOT_DIR, dataDir: DATA_DIR })

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
}

const serializeForHtmlScript = (obj) =>
  JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

let cachedTemplate = null
const getIndexTemplate = () => {
  if (cachedTemplate) return cachedTemplate
  const indexPath = path.join(DIST_DIR, 'index.html')
  cachedTemplate = fs.readFileSync(indexPath, 'utf8')
  return cachedTemplate
}

const serveIndexHtml = async (req, res) => {
  try {
    const template = getIndexTemplate()
    const { data } = await storage.readPortfolioData()
    const injection = `<script>window.__PORTFOLIO_DATA__=${serializeForHtmlScript(data)};</script>`
    const html = template.includes('</head>')
      ? template.replace('</head>', `  ${injection}\n  </head>`)
      : `${injection}${template}`

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache'
    })
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    res.end(html)
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(err?.message || 'Gagal memuat index.html. Jalankan npm run build terlebih dahulu.')
  }
}

const handleApiRequest = createApiMiddleware({
  rootDir: ROOT_DIR,
  dataDir: DATA_DIR,
  storage
})

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleApiRequest(req, res)
    if (handled) return

    const method = String(req.method || 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Method Not Allowed')
      return
    }

    const urlObj = new URL(req.url || '/', 'http://localhost')
    const rawPathname = decodeURIComponent(urlObj.pathname)
    if (rawPathname === '/' || rawPathname === '/index.html') {
      await serveIndexHtml(req, res)
      return
    }

    const relativePath = rawPathname.replace(/^\/+/, '')
    const resolved = path.resolve(DIST_DIR, relativePath)
    if (
      resolved.startsWith(`${DIST_DIR}${path.sep}`) &&
      fs.existsSync(resolved) &&
      fs.statSync(resolved).isFile()
    ) {
      const ext = path.extname(resolved).toLowerCase()
      const contentType = MIME_TYPES[ext] || 'application/octet-stream'
      const cacheControl = rawPathname.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : ext === '.html'
          ? 'no-cache'
          : 'public, max-age=3600'

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff'
      })
      if (method === 'HEAD') {
        res.end()
        return
      }
      fs.createReadStream(resolved).pipe(res)
      return
    }

    if (path.extname(rawPathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not Found')
      return
    }

    await serveIndexHtml(req, res)
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(err?.message || 'Internal Server Error')
    }
  }
})

server.listen(PORT, HOST, () => {
  console.log(`Portfolio server running at http://${HOST}:${PORT} (data: ${DATA_DIR})`)
})

const shutdown = (signal) => {
  console.log(`Received ${signal}, shutting down...`)
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
