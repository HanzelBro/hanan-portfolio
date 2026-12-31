import assert from 'node:assert'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { Writable } from 'node:stream'
import {
  validatePortfolioData,
  validateImageUpload,
  sanitizePortfolioText,
  countEmDashes
} from '../src/data/portfolioValidator.js'
import {
  profileData,
  projectsData,
  getBasePortfolioSnapshot,
  applyLivePortfolioData,
  applyPortfolioPreview,
  resetPortfolioPreview,
  isPreviewMode
} from '../src/data/portfolioData.js'
import {
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  buildSessionCookie,
  createLoginRateLimiter
} from '../server/auth.js'
import {
  readPortfolioData,
  savePortfolioData,
  restoreLatestBackup,
  resolveUploadFile,
  createStorage
} from '../server/storage.js'
import { createApiMiddleware, assertSameOrigin } from '../server/handler.js'
import { getOrCreateSessionSecret } from '../server/env.js'
import { PAGES, resolveRouteFromHash } from '../src/composables/useRouter.js'

console.log('=== Running Admin Editor Self-Checks ===')

const defaultJsonPath = path.resolve('src/data/portfolioData.json')
const rawJson = JSON.parse(fs.readFileSync(defaultJsonPath, 'utf8'))

const makePaddedBase64 = (headerBytes, size = 2048) => {
  const buf = Buffer.alloc(size, 0)
  headerBytes.forEach((b, i) => {
    buf[i] = b
  })
  return buf.toString('base64')
}

const jpegBytes = [0xff, 0xd8, 0xff, 0xe0]
const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const webpBytes = [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]

// 1. Canonical JSON passes validator
const baseResult = validatePortfolioData(rawJson)
assert.strictEqual(baseResult.valid, true, `portfolioData.json harus valid: ${JSON.stringify(baseResult.errors)}`)

// 2. Privacy & antislop validator checks + /uploads/ support
const withEmDash = structuredClone(rawJson)
withEmDash.profileData.bio = 'Halo \u2014 dunia'
assert.strictEqual(countEmDashes(withEmDash), 1, 'countEmDashes harus mendeteksi 1 em-dash')
assert.strictEqual(validatePortfolioData(withEmDash).valid, false, 'Em-dash harus ditolak')
const cleaned = sanitizePortfolioText(withEmDash)
assert.strictEqual(countEmDashes(cleaned), 0, 'sanitizePortfolioText harus membersihkan em-dash')
assert.strictEqual(validatePortfolioData(cleaned).valid, true, 'Data setelah sanitasi harus valid')

const withPhone = structuredClone(rawJson)
withPhone.profileData.bio = 'Hubungi 081234567890 sekarang'
assert.strictEqual(validatePortfolioData(withPhone).valid, false, 'Nomor telepon pribadi harus ditolak')

const withValidProfilePhone = structuredClone(rawJson)
withValidProfilePhone.profileData.phone = '+62 812 3456 7890'
assert.strictEqual(validatePortfolioData(withValidProfilePhone).valid, true, 'profileData.phone valid harus diterima')

const withInvalidProfilePhone = structuredClone(rawJson)
withInvalidProfilePhone.profileData.phone = 'abc'
assert.strictEqual(validatePortfolioData(withInvalidProfilePhone).valid, false, 'profileData.phone tidak valid harus ditolak')

const withNim = structuredClone(rawJson)
withNim.profileData.bio = 'Mahasiswa NIM 4202501099'
assert.strictEqual(validatePortfolioData(withNim).valid, false, 'NIM harus ditolak')

const withFolder = structuredClone(rawJson)
withFolder.certificationsData[0].url = 'https://drive.google.com/drive/folders/abc123'
assert.strictEqual(validatePortfolioData(withFolder).valid, false, 'Link folder Google Drive harus ditolak')

const withJsUrl = structuredClone(rawJson)
withJsUrl.projectsData[0].demoUrl = 'javascript:alert(1)'
assert.strictEqual(validatePortfolioData(withJsUrl).valid, false, 'javascript: URL harus ditolak')

const withValidSpotify = structuredClone(rawJson)
withValidSpotify.profileData.spotifyUrl = 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'
assert.strictEqual(validatePortfolioData(withValidSpotify).valid, true, 'URL Spotify valid harus diterima')

const withInvalidSpotify = structuredClone(rawJson)
withInvalidSpotify.profileData.spotifyUrl = 'https://invalid-music.test/playlist/123'
assert.strictEqual(validatePortfolioData(withInvalidSpotify).valid, false, 'URL Spotify tidak valid harus ditolak')

const withBadCategory = structuredClone(rawJson)
withBadCategory.projectsData[0].category = 'tidak-ada'
assert.strictEqual(validatePortfolioData(withBadCategory).valid, false, 'Kategori proyek tidak terdaftar harus ditolak')

const withDupId = structuredClone(rawJson)
withDupId.projectsData[1].id = withDupId.projectsData[0].id
assert.strictEqual(validatePortfolioData(withDupId).valid, false, 'ID proyek duplikat harus ditolak')

const withUploadAvatar = structuredClone(rawJson)
withUploadAvatar.profileData.avatar = '/uploads/test-avatar-1.webp'
assert.strictEqual(validatePortfolioData(withUploadAvatar).valid, true, 'Path /uploads/ valid harus diterima')

const withTraversalUpload = structuredClone(rawJson)
withTraversalUpload.profileData.avatar = '/uploads/../evil.webp'
assert.strictEqual(validatePortfolioData(withTraversalUpload).valid, false, 'Path traversal /uploads/ harus ditolak')

// 3. Image upload validation
assert.strictEqual(validateImageUpload({ filename: 'cover-1.jpg', mimeType: 'image/jpeg', base64: makePaddedBase64(jpegBytes) }).valid, true)
assert.strictEqual(validateImageUpload({ filename: 'cover-2.png', mimeType: 'image/png', base64: makePaddedBase64(pngBytes) }).valid, true)
assert.strictEqual(validateImageUpload({ filename: 'cover-3.webp', mimeType: 'image/webp', base64: makePaddedBase64(webpBytes) }).valid, true)
assert.strictEqual(validateImageUpload({ filename: '../evil.jpg', mimeType: 'image/jpeg', base64: makePaddedBase64(jpegBytes) }).valid, false, 'Path traversal harus ditolak')
assert.strictEqual(validateImageUpload({ filename: 'spoof.png', mimeType: 'image/png', base64: makePaddedBase64(jpegBytes) }).valid, false, 'Magic bytes tidak cocok harus ditolak')
assert.strictEqual(validateImageUpload({ filename: 'big.jpg', mimeType: 'image/jpeg', base64: makePaddedBase64(jpegBytes, 950 * 1024) }).valid, false, 'Gambar > 900 KB harus ditolak')
assert.strictEqual(validateImageUpload({ filename: 'script.svg', mimeType: 'image/svg+xml', base64: makePaddedBase64(pngBytes) }).valid, false, 'SVG tidak boleh diupload')

// 4. Auth helpers & rate limiter
assert.strictEqual(verifyPassword('secret', {}).misconfigured, true, 'Harus mendeteksi env password kosong')
assert.strictEqual(verifyPassword('rahasia123', { ADMIN_PASSWORD: 'rahasia123' }).ok, true)
assert.strictEqual(verifyPassword('salah', { ADMIN_PASSWORD: 'rahasia123' }).ok, false)

const salt = crypto.randomBytes(16).toString('hex')
const derived = crypto.scryptSync('SuperAman!2026', Buffer.from(salt, 'hex'), 64).toString('hex')
const scryptEnv = { ADMIN_PASSWORD_HASH: `scrypt:${salt}:${derived}` }
assert.strictEqual(verifyPassword('SuperAman!2026', scryptEnv).ok, true)
assert.strictEqual(verifyPassword('wrongpass', scryptEnv).ok, false)

const shaHex = crypto.createHash('sha256').update('ShaPass!2026').digest('hex')
assert.strictEqual(verifyPassword('ShaPass!2026', { ADMIN_PASSWORD_HASH: `sha256:${shaHex}` }).ok, true)
assert.strictEqual(verifyPassword('wrong', { ADMIN_PASSWORD_HASH: `sha256:${shaHex}` }).ok, false)

const secret = 'test-session-secret-0123456789abcdef'
const token = createSessionToken(secret, 1_700_000_000_000)
assert.ok(verifySessionToken(token, secret, 1_700_000_060_000), 'Token valid harus lulus')
assert.strictEqual(verifySessionToken(token, secret, 1_700_050_000_000), null, 'Token kedaluwarsa harus ditolak')
assert.strictEqual(verifySessionToken(token + 'x', secret, 1_700_000_060_000), null, 'Token modifikasi harus ditolak')
assert.strictEqual(verifySessionToken(token, 'other-secret', 1_700_000_060_000), null, 'Secret berbeda harus ditolak')

const cookieHeader = buildSessionCookie(token, { headers: { 'x-forwarded-proto': 'https' }, socket: {} })
assert.ok(cookieHeader.includes('HttpOnly') && cookieHeader.includes('SameSite=Lax') && cookieHeader.includes('Secure'))

const limiter = createLoginRateLimiter({ maxAttempts: 2, windowMs: 60_000 })
assert.strictEqual(limiter.check('1.2.3.4', 1000).allowed, true)
limiter.recordFailure('1.2.3.4', 1000)
assert.strictEqual(limiter.check('1.2.3.4', 1001).allowed, true)
limiter.recordFailure('1.2.3.4', 1002)
assert.strictEqual(limiter.check('1.2.3.4', 1003).allowed, false, 'Harus terkunci setelah maxAttempts')
limiter.reset('1.2.3.4')
assert.strictEqual(limiter.check('1.2.3.4', 1004).allowed, true, 'Reset harus membuka kunci')

// 5. Storage direct-save, auto-backup & restore (temp dir)
const tmpStorageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-storage-'))
try {
  const autoSecret1 = getOrCreateSessionSecret(tmpStorageDir, {})
  const autoSecret2 = getOrCreateSessionSecret(tmpStorageDir, {})
  assert.strictEqual(autoSecret1, autoSecret2, 'Session secret otomatis harus persisten')
  assert.ok(autoSecret1.length >= 64, 'Session secret otomatis harus 32 byte hex')

  const initial = readPortfolioData(tmpStorageDir, defaultJsonPath)
  assert.strictEqual(initial.source, 'default')
  assert.strictEqual(initial.backupsCount, 0)

  const v1 = structuredClone(rawJson)
  v1.profileData.bio = 'Bio versi pertama dari VPS'
  v1.profileData.avatar = '/uploads/avatar-v1.webp'
  const saved1 = savePortfolioData({
    dataDir: tmpStorageDir,
    defaultJsonPath,
    data: v1,
    images: [{ filename: 'avatar-v1.webp', mimeType: 'image/webp', base64: makePaddedBase64(webpBytes) }]
  })
  assert.strictEqual(saved1.ok, true)
  assert.deepStrictEqual(saved1.savedImages, ['/uploads/avatar-v1.webp'])
  assert.ok(resolveUploadFile(tmpStorageDir, 'avatar-v1.webp'), 'File upload harus tersimpan')
  assert.strictEqual(resolveUploadFile(tmpStorageDir, '../secret.json'), null, 'Traversal upload harus ditolak')
  assert.strictEqual(saved1.backupsCount, 1)

  const v2 = structuredClone(v1)
  v2.profileData.bio = 'Bio versi kedua'
  const saved2 = savePortfolioData({ dataDir: tmpStorageDir, defaultJsonPath, data: v2, images: [] })
  assert.strictEqual(saved2.backupsCount, 2)
  assert.strictEqual(readPortfolioData(tmpStorageDir, defaultJsonPath).data.profileData.bio, 'Bio versi kedua')

  const restored = restoreLatestBackup({ dataDir: tmpStorageDir })
  assert.strictEqual(restored.data.profileData.bio, 'Bio versi pertama dari VPS')
  assert.strictEqual(restored.backupsCount, 1)
} finally {
  fs.rmSync(tmpStorageDir, { recursive: true, force: true })
}

// 6. Live HTTP end-to-end test via server/handler.js
const sameOriginCheck = assertSameOrigin({
  method: 'PUT',
  headers: { origin: 'https://hanan.my.id', host: 'hanan.my.id' }
})
assert.strictEqual(sameOriginCheck.ok, true)

const crossOriginCheck = assertSameOrigin({
  method: 'PUT',
  headers: { origin: 'https://evil.site', host: 'hanan.my.id' }
})
assert.strictEqual(crossOriginCheck.ok, false)

const tmpHttpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-http-'))
const testEnv = { ADMIN_PASSWORD: 'test-vps-password' }
const handleApi = createApiMiddleware({
  rootDir: process.cwd(),
  dataDir: tmpHttpDir,
  env: testEnv
})
const server = http.createServer(async (req, res) => {
  const handled = await handleApi(req, res)
  if (!handled) {
    res.writeHead(404)
    res.end('not handled')
  }
})

try {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  // Public GET /api/portfolio
  const pubRes = await fetch(`${baseUrl}/api/portfolio`)
  assert.strictEqual(pubRes.status, 200)
  const pubBody = await pubRes.json()
  assert.strictEqual(pubBody.source, 'default')

  // Unauthenticated GET /api/admin/content -> 401
  const unauthRes = await fetch(`${baseUrl}/api/admin/content`)
  assert.strictEqual(unauthRes.status, 401)

  // Wrong password -> 401
  const badLogin = await fetch(`${baseUrl}/api/admin/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ password: 'wrong' })
  })
  assert.strictEqual(badLogin.status, 401)

  // Valid login -> 200 + Set-Cookie
  const loginRes = await fetch(`${baseUrl}/api/admin/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ password: 'test-vps-password' })
  })
  assert.strictEqual(loginRes.status, 200)
  const rawSetCookie = loginRes.headers.get('set-cookie') || ''
  assert.ok(rawSetCookie.includes('portfolio_admin_session='))
  const cookiePair = rawSetCookie.split(';')[0]

  // Save updated bio + image
  const updatedData = structuredClone(rawJson)
  updatedData.profileData.bio = 'Live E2E update tanpa PR'
  updatedData.profileData.avatar = '/uploads/e2e-avatar.webp'
  const saveRes = await fetch(`${baseUrl}/api/admin/content`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookiePair, Origin: baseUrl },
    body: JSON.stringify({
      data: updatedData,
      images: [{ filename: 'e2e-avatar.webp', mimeType: 'image/webp', base64: makePaddedBase64(webpBytes) }]
    })
  })
  assert.strictEqual(saveRes.status, 200)

  // Public API reflects update immediately
  const pubAfter = await (await fetch(`${baseUrl}/api/portfolio`)).json()
  assert.strictEqual(pubAfter.source, 'disk')
  assert.strictEqual(pubAfter.data.profileData.bio, 'Live E2E update tanpa PR')

  // Uploaded image is served cleanly
  const imgRes = await fetch(`${baseUrl}/uploads/e2e-avatar.webp`)
  assert.strictEqual(imgRes.status, 200)
  assert.strictEqual(imgRes.headers.get('content-type'), 'image/webp')
  const imgBuf = Buffer.from(await imgRes.arrayBuffer())
  assert.strictEqual(imgBuf.byteLength, 2048)

  // Restore latest backup -> reverts to initial default bio
  const restoreRes = await fetch(`${baseUrl}/api/admin/restore`, {
    method: 'POST',
    headers: { Cookie: cookiePair, Origin: baseUrl }
  })
  assert.strictEqual(restoreRes.status, 200)
  const restoredJson = await restoreRes.json()
  assert.strictEqual(restoredJson.data.profileData.bio, rawJson.profileData.bio)

  // Logout clears cookie
  const logoutRes = await fetch(`${baseUrl}/api/admin/auth`, {
    method: 'DELETE',
    headers: { Cookie: cookiePair, Origin: baseUrl }
  })
  assert.strictEqual(logoutRes.status, 200)
  assert.ok((logoutRes.headers.get('set-cookie') || '').includes('Max-Age=0'))
} finally {
  server.close()
  fs.rmSync(tmpHttpDir, { recursive: true, force: true })
}

// 7. Reactive Live Preview, live data apply & hidden #/admin route check
const origProfileRef = profileData
const origProjectsRef = projectsData
const origName = profileData.name
const previewDraft = getBasePortfolioSnapshot()
previewDraft.profileData.name = 'Hanan Preview Mode'
previewDraft.profileData.avatar = '/uploads/pending-avatar.webp'
applyPortfolioPreview(previewDraft, { '/uploads/pending-avatar.webp': 'data:image/webp;base64,AAAA' })
assert.strictEqual(isPreviewMode.value, true)
assert.strictEqual(profileData, origProfileRef, 'Identitas objek reaktif profileData harus tetap sama')
assert.strictEqual(projectsData, origProjectsRef, 'Identitas array reaktif projectsData harus tetap sama')
assert.strictEqual(profileData.name, 'Hanan Preview Mode')
assert.strictEqual(profileData.avatar, 'data:image/webp;base64,AAAA')

resetPortfolioPreview()
assert.strictEqual(isPreviewMode.value, false)
assert.strictEqual(profileData.name, origName)

const liveUpdate = getBasePortfolioSnapshot()
liveUpdate.profileData.name = 'Hanan Live Updated'
applyLivePortfolioData(liveUpdate)
assert.strictEqual(profileData.name, 'Hanan Live Updated')
applyLivePortfolioData(rawJson)
assert.strictEqual(profileData.name, origName)

assert.strictEqual(PAGES.length, 3, 'PAGES publik harus tetap 3 laman')
assert.strictEqual(PAGES.some((p) => p.id === 'admin'), false, 'admin tidak boleh muncul di PAGES publik')
assert.strictEqual(resolveRouteFromHash('#/admin').page, 'admin')
assert.strictEqual(resolveRouteFromHash('#/ADMIN').page, 'admin')

// 8. Vercel Blob adapter roundtrip (mock in-memory client)
const makeMockBlobClient = () => {
  const store = new Map()
  return {
    store,
    async put(pathname, body, options = {}) {
      if (store.has(pathname) && options.allowOverwrite === false) {
        throw new Error(`Blob already exists: ${pathname}`)
      }
      const buffer = Buffer.isBuffer(body) ? Buffer.from(body) : Buffer.from(String(body), 'utf8')
      const entry = {
        pathname,
        url: `https://mock.blob.vercel-storage.com/${pathname}`,
        buffer,
        contentType: options.contentType || 'application/octet-stream',
        uploadedAt: new Date().toISOString()
      }
      store.set(pathname, entry)
      return { pathname: entry.pathname, url: entry.url }
    },
    async get(pathname) {
      const entry = store.get(pathname)
      if (!entry) return null
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(entry.buffer)
          controller.close()
        }
      })
      return {
        statusCode: 200,
        stream,
        blob: { pathname: entry.pathname, url: entry.url, uploadedAt: entry.uploadedAt }
      }
    },
    async list({ prefix = '' } = {}) {
      const blobs = []
      for (const entry of store.values()) {
        if (entry.pathname.startsWith(prefix)) {
          blobs.push({ pathname: entry.pathname, url: entry.url, uploadedAt: entry.uploadedAt })
        }
      }
      return { blobs }
    },
    async del(targets) {
      const list = Array.isArray(targets) ? targets : [targets]
      for (const target of list) {
        for (const [key, entry] of store.entries()) {
          if (key === target || entry.url === target) {
            store.delete(key)
          }
        }
      }
    }
  }
}

const mockBlob = makeMockBlobClient()
const blobStorage = createStorage({
  rootDir: process.cwd(),
  defaultJsonPath,
  env: { BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test' },
  blobClient: mockBlob
})
assert.strictEqual(blobStorage.mode, 'blob')
assert.strictEqual(blobStorage.isWritable, true)

const blobInit = await blobStorage.readPortfolioData()
assert.strictEqual(blobInit.source, 'default')
assert.strictEqual(blobInit.storageMode, 'blob')

const blobV1 = structuredClone(rawJson)
blobV1.profileData.bio = 'Bio dari Vercel Blob'
blobV1.profileData.avatar = '/uploads/blob-avatar.webp'
const blobSaved1 = await blobStorage.savePortfolioData({
  data: blobV1,
  images: [{ filename: 'blob-avatar.webp', mimeType: 'image/webp', base64: makePaddedBase64(webpBytes) }]
})
assert.strictEqual(blobSaved1.ok, true)
assert.deepStrictEqual(blobSaved1.savedImages, ['/uploads/blob-avatar.webp'])
assert.strictEqual(blobSaved1.backupsCount, 1)

const blobLive = await blobStorage.readPortfolioData()
assert.strictEqual(blobLive.source, 'blob')
assert.strictEqual(blobLive.data.profileData.bio, 'Bio dari Vercel Blob')

const blobUpload = await blobStorage.readUploadFile('blob-avatar.webp')
assert.ok(blobUpload && blobUpload.contentType === 'image/webp' && blobUpload.size === 2048)
assert.strictEqual(await blobStorage.readUploadFile('../bad.webp'), null)

for (let i = 2; i <= 17; i += 1) {
  const next = structuredClone(blobV1)
  next.profileData.bio = `Bio Blob versi ${i}`
  await blobStorage.savePortfolioData({ data: next, images: [] })
  await new Promise((r) => setTimeout(r, 2))
}
const blobBackupsAfterPrune = await blobStorage.listBackups()
assert.strictEqual(blobBackupsAfterPrune.length, 15, 'Backup Blob harus dipangkas maksimal 15')

const blobRestored = await blobStorage.restoreLatestBackup()
assert.strictEqual(blobRestored.data.profileData.bio, 'Bio Blob versi 16')
assert.strictEqual(blobRestored.backupsCount, 14)

// 9. Vercel read-only fallback (no BLOB_READ_WRITE_TOKEN)
const roEnv = {
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_PROJECT_ID: 'prj_test',
  ADMIN_PASSWORD: 'ro-password'
}
const roSecret1 = getOrCreateSessionSecret('/nonexistent-readonly-path', roEnv)
const roSecret2 = getOrCreateSessionSecret('/nonexistent-readonly-path', roEnv)
assert.strictEqual(roSecret1, roSecret2, 'Secret deterministik Vercel harus konsisten')
assert.strictEqual(roSecret1.length, 64)

const roStorage = createStorage({ rootDir: process.cwd(), defaultJsonPath, env: roEnv })
assert.strictEqual(roStorage.mode, 'readonly')
assert.strictEqual(roStorage.isWritable, false)
const roHandler = createApiMiddleware({ rootDir: process.cwd(), env: roEnv, storage: roStorage })

const invokeMockReq = async (fn, { method = 'GET', url = '/', headers = {}, body, query } = {}) => {
  let statusCode = 200
  let resHeaders = {}
  const chunks = []
  const res = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
      callback()
    }
  })
  res.writeHead = (status, hdrs = {}) => {
    statusCode = status
    resHeaders = { ...hdrs }
  }
  const done = new Promise((resolve, reject) => {
    res.on('finish', resolve)
    res.on('error', reject)
  })
  const req = { method, url, headers, socket: { remoteAddress: '127.0.0.1' } }
  if (body !== undefined) req.body = body
  if (query !== undefined) req.query = query
  await fn(req, res)
  await done
  return {
    status: statusCode,
    headers: resHeaders,
    buffer: Buffer.concat(chunks),
    json() {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'))
    }
  }
}

const roPortfolio = await invokeMockReq(roHandler, { url: '/api/portfolio' })
assert.strictEqual(roPortfolio.status, 200)
assert.strictEqual(roPortfolio.json().storageMode, 'readonly')

const roAuthGet = await invokeMockReq(roHandler, { url: '/api/admin/auth' })
assert.strictEqual(roAuthGet.status, 200)
assert.strictEqual(roAuthGet.json().storageWritable, false)

const roLogin = await invokeMockReq(roHandler, {
  method: 'POST',
  url: '/api/admin/auth',
  headers: { 'content-type': 'application/json', host: 'example.vercel.app', origin: 'https://example.vercel.app' },
  body: { password: 'ro-password' }
})
assert.strictEqual(roLogin.status, 200)
const roCookie = String(roLogin.headers['Set-Cookie'] || '').split(';')[0]

const roSave = await invokeMockReq(roHandler, {
  method: 'PUT',
  url: '/api/admin/content',
  headers: { 'content-type': 'application/json', host: 'example.vercel.app', origin: 'https://example.vercel.app', cookie: roCookie },
  body: { data: rawJson, images: [] }
})
assert.strictEqual(roSave.status, 503, 'Simpan di mode readonly Vercel harus mengembalikan 503')

// 10. Vercel Function wrappers (api/*) with pre-parsed req.body and req.query.file
const tmpApiDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-api-wrap-'))
const prevDataDir = process.env.DATA_DIR
const prevAdminPw = process.env.ADMIN_PASSWORD
const prevVercel = process.env.VERCEL
const prevVercelEnv = process.env.VERCEL_ENV
const prevBlob = process.env.BLOB_READ_WRITE_TOKEN
process.env.DATA_DIR = tmpApiDataDir
process.env.ADMIN_PASSWORD = 'wrap-test-password'
delete process.env.VERCEL
delete process.env.VERCEL_ENV
delete process.env.BLOB_READ_WRITE_TOKEN

try {
  const { default: portfolioFn } = await import('../api/portfolio.js')
  const { default: authFn } = await import('../api/admin/auth.js')
  const { default: contentFn } = await import('../api/admin/content.js')
  const { default: uploadsFn } = await import('../api/uploads.js')

  const pRes = await invokeMockReq(portfolioFn, { url: '/api/portfolio' })
  assert.strictEqual(pRes.status, 200)
  assert.strictEqual(pRes.json().source, 'default')

  const aRes = await invokeMockReq(authFn, {
    method: 'POST',
    url: '/api/admin/auth',
    headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
    body: { password: 'wrap-test-password' }
  })
  assert.strictEqual(aRes.status, 200)
  const wrapCookie = String(aRes.headers['Set-Cookie'] || '').split(';')[0]

  const wrapDraft = structuredClone(rawJson)
  wrapDraft.profileData.bio = 'Saved via Vercel wrapper'
  wrapDraft.profileData.avatar = '/uploads/wrap-avatar.webp'
  const cRes = await invokeMockReq(contentFn, {
    method: 'PUT',
    url: '/api/admin/content',
    headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: wrapCookie },
    body: {
      data: wrapDraft,
      images: [{ filename: 'wrap-avatar.webp', mimeType: 'image/webp', base64: makePaddedBase64(webpBytes) }]
    }
  })
  assert.strictEqual(cRes.status, 200)

  const uRes = await invokeMockReq(uploadsFn, {
    method: 'GET',
    url: '/api/uploads?file=wrap-avatar.webp',
    query: { file: 'wrap-avatar.webp' }
  })
  assert.strictEqual(uRes.status, 200)
  assert.strictEqual(uRes.headers['Content-Type'], 'image/webp')
  assert.strictEqual(uRes.buffer.byteLength, 2048)

  const uMissing = await invokeMockReq(uploadsFn, { method: 'GET', url: '/api/uploads', query: {} })
  assert.strictEqual(uMissing.status, 404)
} finally {
  if (prevDataDir === undefined) delete process.env.DATA_DIR
  else process.env.DATA_DIR = prevDataDir
  if (prevAdminPw === undefined) delete process.env.ADMIN_PASSWORD
  else process.env.ADMIN_PASSWORD = prevAdminPw
  if (prevVercel === undefined) delete process.env.VERCEL
  else process.env.VERCEL = prevVercel
  if (prevVercelEnv === undefined) delete process.env.VERCEL_ENV
  else process.env.VERCEL_ENV = prevVercelEnv
  if (prevBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN
  else process.env.BLOB_READ_WRITE_TOKEN = prevBlob
  fs.rmSync(tmpApiDataDir, { recursive: true, force: true })
}

console.log('✓ Semua 10 pengujian admin editor berhasil!')
