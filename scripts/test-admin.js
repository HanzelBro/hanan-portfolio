import assert from 'node:assert'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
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
  resolveUploadFile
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

const withNim = structuredClone(rawJson)
withNim.profileData.bio = 'Mahasiswa NIM 4202501099'
assert.strictEqual(validatePortfolioData(withNim).valid, false, 'NIM harus ditolak')

const withFolder = structuredClone(rawJson)
withFolder.certificationsData[0].url = 'https://drive.google.com/drive/folders/abc123'
assert.strictEqual(validatePortfolioData(withFolder).valid, false, 'Link folder Google Drive harus ditolak')

const withJsUrl = structuredClone(rawJson)
withJsUrl.projectsData[0].demoUrl = 'javascript:alert(1)'
assert.strictEqual(validatePortfolioData(withJsUrl).valid, false, 'javascript: URL harus ditolak')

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

console.log('✓ Semua 7 pengujian admin editor berhasil!')
