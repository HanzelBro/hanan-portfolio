import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  validatePortfolioData,
  validateImageUpload,
  MAX_IMAGES_PER_PUBLISH
} from '../src/data/portfolioValidator.js'
import { isVercelReadOnlyEnv } from './env.js'

const MAX_BACKUPS = 15
const BACKUP_FILE_RE = /^portfolio-[a-zA-Z0-9._-]+\.json$/
const SAFE_UPLOAD_NAME_RE = /^[a-z0-9][a-z0-9-_]{1,60}\.(jpg|jpeg|png|webp)$/
const DEFAULT_DATA_URL = new URL('../src/data/portfolioData.json', import.meta.url)

const BLOB_LIVE_KEY = 'portfolio/portfolio.json'
const BLOB_BACKUP_PREFIX = 'portfolio/backups/'
const BLOB_UPLOAD_PREFIX = 'portfolio/uploads/'
const BLOB_BACKUP_KEY_RE = /^portfolio\/backups\/portfolio-[a-zA-Z0-9._-]+\.json$/
const READONLY_ERROR_MSG =
  'Storage Vercel belum terhubung. Hubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN) di dashboard Vercel agar perubahan bisa disimpan permanen.'

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
}

export const DEFAULT_DATA_PATH = (rootDir = process.cwd()) =>
  path.resolve(rootDir, 'src/data/portfolioData.json')

const readDefaultRaw = (defaultJsonPath) => {
  if (defaultJsonPath && fs.existsSync(defaultJsonPath)) {
    return fs.readFileSync(defaultJsonPath, 'utf8')
  }
  return fs.readFileSync(DEFAULT_DATA_URL, 'utf8')
}

const makeBackupFilename = () => {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const suffix = crypto.randomBytes(2).toString('hex')
  return `portfolio-${stamp}-${suffix}.json`
}

const validateSavePayload = (data, images) => {
  const validation = validatePortfolioData(data)
  if (!validation.valid) {
    const err = new Error(`Validasi gagal (${validation.errors.length} masalah).`)
    err.status = 400
    err.errors = validation.errors
    throw err
  }

  if (!Array.isArray(images)) {
    const err = new Error('Field images harus berupa array.')
    err.status = 400
    throw err
  }

  if (images.length > MAX_IMAGES_PER_PUBLISH) {
    const err = new Error(`Maksimal ${MAX_IMAGES_PER_PUBLISH} gambar per simpan.`)
    err.status = 400
    throw err
  }

  for (const img of images) {
    const result = validateImageUpload(img)
    if (!result.valid) {
      const err = new Error(result.message)
      err.status = 400
      throw err
    }
  }
}

const atomicWriteFile = (filePath, content) => {
  const dir = path.dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${crypto.randomBytes(2).toString('hex')}.tmp`
  fs.writeFileSync(tmpPath, content)
  fs.renameSync(tmpPath, filePath)
}

export const listBackups = (dataDir) => {
  const backupsDir = path.join(dataDir, 'backups')
  if (!fs.existsSync(backupsDir)) return []
  return fs
    .readdirSync(backupsDir)
    .filter((name) => BACKUP_FILE_RE.test(name))
    .sort()
    .reverse()
}

export const readPortfolioData = (dataDir, defaultJsonPath = DEFAULT_DATA_PATH()) => {
  const livePath = path.join(dataDir, 'portfolio.json')
  const backupsCount = listBackups(dataDir).length

  if (fs.existsSync(livePath)) {
    const raw = fs.readFileSync(livePath, 'utf8')
    const stat = fs.statSync(livePath)
    return {
      data: JSON.parse(raw),
      updatedAt: stat.mtime.toISOString(),
      source: 'disk',
      backupsCount
    }
  }

  const rawDefault = readDefaultRaw(defaultJsonPath)
  return {
    data: JSON.parse(rawDefault),
    updatedAt: null,
    source: 'default',
    backupsCount
  }
}

export const savePortfolioData = ({
  dataDir,
  defaultJsonPath = DEFAULT_DATA_PATH(),
  data,
  images = []
}) => {
  validateSavePayload(data, images)

  const uploadsDir = path.join(dataDir, 'uploads')
  const backupsDir = path.join(dataDir, 'backups')
  fs.mkdirSync(uploadsDir, { recursive: true })
  fs.mkdirSync(backupsDir, { recursive: true })

  const savedImages = []
  for (const img of images) {
    const safeName = path.basename(img.filename)
    const targetPath = path.join(uploadsDir, safeName)
    const buffer = Buffer.from(img.base64.replace(/\s+/g, ''), 'base64')
    atomicWriteFile(targetPath, buffer)
    savedImages.push(`/uploads/${safeName}`)
  }

  const livePath = path.join(dataDir, 'portfolio.json')
  if (fs.existsSync(livePath)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const suffix = crypto.randomBytes(2).toString('hex')
    const backupName = `portfolio-${stamp}-${suffix}.json`
    const currentRaw = fs.readFileSync(livePath)
    atomicWriteFile(path.join(backupsDir, backupName), currentRaw)
  } else if (fs.existsSync(defaultJsonPath)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const suffix = crypto.randomBytes(2).toString('hex')
    const backupName = `portfolio-${stamp}-${suffix}.json`
    const defaultRaw = fs.readFileSync(defaultJsonPath)
    atomicWriteFile(path.join(backupsDir, backupName), defaultRaw)
  }

  const allBackups = listBackups(dataDir)
  for (const oldName of allBackups.slice(MAX_BACKUPS)) {
    try {
      fs.unlinkSync(path.join(backupsDir, oldName))
    } catch {
      // Ignore cleanup error
    }
  }

  const nextJson = `${JSON.stringify(data, null, 2)}\n`
  atomicWriteFile(livePath, nextJson)

  return {
    ok: true,
    updatedAt: new Date().toISOString(),
    savedImages,
    backupsCount: listBackups(dataDir).length
  }
}

export const restoreLatestBackup = ({ dataDir }) => {
  const backups = listBackups(dataDir)
  if (backups.length === 0) {
    const err = new Error('Belum ada backup sebelumnya untuk dipulihkan.')
    err.status = 404
    throw err
  }

  const backupsDir = path.join(dataDir, 'backups')
  const latestName = backups[0]
  const latestPath = path.join(backupsDir, latestName)
  const raw = fs.readFileSync(latestPath, 'utf8')
  const parsed = JSON.parse(raw)

  const validation = validatePortfolioData(parsed)
  if (!validation.valid) {
    const err = new Error('File backup tidak valid dan gagal dipulihkan.')
    err.status = 500
    throw err
  }

  const livePath = path.join(dataDir, 'portfolio.json')
  atomicWriteFile(livePath, `${JSON.stringify(parsed, null, 2)}\n`)
  fs.unlinkSync(latestPath)

  return {
    ok: true,
    data: parsed,
    updatedAt: new Date().toISOString(),
    backupsCount: listBackups(dataDir).length
  }
}

export const resolveUploadFile = (dataDir, rawFilename) => {
  if (typeof rawFilename !== 'string' || !SAFE_UPLOAD_NAME_RE.test(rawFilename)) {
    return null
  }
  const uploadsDir = path.resolve(dataDir, 'uploads')
  const resolved = path.resolve(uploadsDir, rawFilename)
  if (!resolved.startsWith(`${uploadsDir}${path.sep}`)) {
    return null
  }
  if (!fs.existsSync(resolved)) return null
  const stat = fs.statSync(resolved)
  if (!stat.isFile()) return null

  const ext = path.extname(rawFilename).toLowerCase()
  const contentType = EXT_TO_MIME[ext]
  if (!contentType) return null

  return { filePath: resolved, contentType }
}

const createReadOnlyError = () => {
  const err = new Error(READONLY_ERROR_MSG)
  err.status = 503
  return err
}

export const createStorage = ({
  rootDir = process.cwd(),
  dataDir,
  defaultJsonPath,
  env = process.env,
  blobClient = null
} = {}) => {
  const resolvedDefaultPath = defaultJsonPath || DEFAULT_DATA_PATH(rootDir)
  const resolvedDataDir = dataDir || path.resolve(rootDir, env.DATA_DIR?.trim() || 'data')
  const blobToken = env.BLOB_READ_WRITE_TOKEN?.trim() || ''
  const useDiskOverride = env.STORAGE_DRIVER?.trim() === 'disk'

  let mode = 'disk'
  if (blobClient || (blobToken && !useDiskOverride)) {
    mode = 'blob'
  } else if (isVercelReadOnlyEnv(env)) {
    mode = 'readonly'
  }

  if (mode === 'disk') {
    return {
      mode,
      isWritable: true,
      async listBackups() {
        return listBackups(resolvedDataDir)
      },
      async readPortfolioData() {
        return { ...readPortfolioData(resolvedDataDir, resolvedDefaultPath), storageMode: mode }
      },
      async savePortfolioData({ data, images = [] }) {
        return savePortfolioData({
          dataDir: resolvedDataDir,
          defaultJsonPath: resolvedDefaultPath,
          data,
          images
        })
      },
      async restoreLatestBackup() {
        return restoreLatestBackup({ dataDir: resolvedDataDir })
      },
      async readUploadFile(rawFilename) {
        const resolved = resolveUploadFile(resolvedDataDir, rawFilename)
        if (!resolved) return null
        const stat = fs.statSync(resolved.filePath)
        return { filePath: resolved.filePath, size: stat.size, contentType: resolved.contentType }
      }
    }
  }

  if (mode === 'readonly') {
    return {
      mode,
      isWritable: false,
      async listBackups() {
        return []
      },
      async readPortfolioData() {
        const rawDefault = readDefaultRaw(resolvedDefaultPath)
        return {
          data: JSON.parse(rawDefault),
          updatedAt: null,
          source: 'default',
          backupsCount: 0,
          storageMode: mode
        }
      },
      async savePortfolioData() {
        throw createReadOnlyError()
      },
      async restoreLatestBackup() {
        throw createReadOnlyError()
      },
      async readUploadFile() {
        return null
      }
    }
  }

  const blobAccess = env.BLOB_ACCESS?.trim() === 'private' ? 'private' : 'public'
  const tokenOpt = blobToken ? { token: blobToken } : {}
  let cachedClient = blobClient

  const getClient = async () => {
    if (cachedClient) return cachedClient
    cachedClient = await import('@vercel/blob')
    return cachedClient
  }

  const readBlobBytes = async (pathname) => {
    const client = await getClient()
    if (typeof client.get === 'function') {
      const res = await client.get(pathname, {
        access: blobAccess,
        useCache: false,
        ...tokenOpt
      })
      if (!res || res.statusCode !== 200 || !res.stream) return null
      const buffer = Buffer.from(await new Response(res.stream).arrayBuffer())
      return {
        buffer,
        uploadedAt: res.blob?.uploadedAt
          ? new Date(res.blob.uploadedAt).toISOString()
          : null
      }
    }

    const listed = await client.list({ prefix: pathname, limit: 10, ...tokenOpt })
    const match = (listed?.blobs || []).find((b) => b.pathname === pathname)
    if (!match?.url) return null
    const res = await fetch(match.url, { cache: 'no-store' })
    if (!res.ok) return null
    const buffer = Buffer.from(await res.arrayBuffer())
    return {
      buffer,
      uploadedAt: match.uploadedAt ? new Date(match.uploadedAt).toISOString() : null
    }
  }

  const listBlobBackups = async () => {
    const client = await getClient()
    const listed = await client.list({ prefix: BLOB_BACKUP_PREFIX, limit: 100, ...tokenOpt })
    return (listed?.blobs || [])
      .filter((b) => BLOB_BACKUP_KEY_RE.test(b.pathname))
      .sort((a, b) => b.pathname.localeCompare(a.pathname))
      .map((b) => ({ pathname: b.pathname, url: b.url }))
  }

  return {
    mode,
    isWritable: true,
    async listBackups() {
      return listBlobBackups()
    },
    async readPortfolioData() {
      const [liveBlob, backups] = await Promise.all([
        readBlobBytes(BLOB_LIVE_KEY),
        listBlobBackups()
      ])
      if (liveBlob) {
        return {
          data: JSON.parse(liveBlob.buffer.toString('utf8')),
          updatedAt: liveBlob.uploadedAt,
          source: 'blob',
          backupsCount: backups.length,
          storageMode: mode
        }
      }
      const rawDefault = readDefaultRaw(resolvedDefaultPath)
      return {
        data: JSON.parse(rawDefault),
        updatedAt: null,
        source: 'default',
        backupsCount: backups.length,
        storageMode: mode
      }
    },
    async savePortfolioData({ data, images = [] }) {
      validateSavePayload(data, images)
      const client = await getClient()

      const savedImages = []
      for (const img of images) {
        const safeName = path.basename(img.filename)
        const buffer = Buffer.from(img.base64.replace(/\s+/g, ''), 'base64')
        const ext = path.extname(safeName).toLowerCase()
        await client.put(`${BLOB_UPLOAD_PREFIX}${safeName}`, buffer, {
          access: blobAccess,
          allowOverwrite: true,
          addRandomSuffix: false,
          contentType: img.mimeType || EXT_TO_MIME[ext] || 'application/octet-stream',
          ...tokenOpt
        })
        savedImages.push(`/uploads/${safeName}`)
      }

      const existingLive = await readBlobBytes(BLOB_LIVE_KEY)
      const backupRaw = existingLive
        ? existingLive.buffer
        : Buffer.from(readDefaultRaw(resolvedDefaultPath), 'utf8')
      const backupName = makeBackupFilename()
      await client.put(`${BLOB_BACKUP_PREFIX}${backupName}`, backupRaw, {
        access: blobAccess,
        allowOverwrite: false,
        addRandomSuffix: false,
        contentType: 'application/json; charset=utf-8',
        ...tokenOpt
      })

      const allBackups = await listBlobBackups()
      const staleBackups = allBackups.slice(MAX_BACKUPS)
      if (staleBackups.length > 0 && typeof client.del === 'function') {
        await client.del(
          staleBackups.map((b) => b.url || b.pathname),
          { ...tokenOpt }
        )
      }

      const nextJson = `${JSON.stringify(data, null, 2)}\n`
      await client.put(BLOB_LIVE_KEY, nextJson, {
        access: blobAccess,
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json; charset=utf-8',
        ...tokenOpt
      })

      const remainingCount = Math.min(allBackups.length, MAX_BACKUPS)
      return {
        ok: true,
        updatedAt: new Date().toISOString(),
        savedImages,
        backupsCount: remainingCount
      }
    },
    async restoreLatestBackup() {
      const client = await getClient()
      const backups = await listBlobBackups()
      if (backups.length === 0) {
        const err = new Error('Belum ada backup sebelumnya untuk dipulihkan.')
        err.status = 404
        throw err
      }

      const latest = backups[0]
      const blobEntry = await readBlobBytes(latest.pathname)
      if (!blobEntry) {
        const err = new Error('File backup tidak ditemukan.')
        err.status = 404
        throw err
      }
      const parsed = JSON.parse(blobEntry.buffer.toString('utf8'))
      const validation = validatePortfolioData(parsed)
      if (!validation.valid) {
        const err = new Error('File backup tidak valid dan gagal dipulihkan.')
        err.status = 500
        throw err
      }

      await client.put(BLOB_LIVE_KEY, `${JSON.stringify(parsed, null, 2)}\n`, {
        access: blobAccess,
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json; charset=utf-8',
        ...tokenOpt
      })
      if (typeof client.del === 'function') {
        await client.del(latest.url || latest.pathname, { ...tokenOpt })
      }

      return {
        ok: true,
        data: parsed,
        updatedAt: new Date().toISOString(),
        backupsCount: Math.max(0, backups.length - 1)
      }
    },
    async readUploadFile(rawFilename) {
      if (typeof rawFilename !== 'string' || !SAFE_UPLOAD_NAME_RE.test(rawFilename)) {
        return null
      }
      const ext = path.extname(rawFilename).toLowerCase()
      const contentType = EXT_TO_MIME[ext]
      if (!contentType) return null

      const entry = await readBlobBytes(`${BLOB_UPLOAD_PREFIX}${rawFilename}`)
      if (!entry) return null
      return {
        buffer: entry.buffer,
        size: entry.buffer.length,
        contentType
      }
    }
  }
}
