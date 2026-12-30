import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  validatePortfolioData,
  validateImageUpload,
  MAX_IMAGES_PER_PUBLISH
} from '../src/data/portfolioValidator.js'

const MAX_BACKUPS = 15
const BACKUP_FILE_RE = /^portfolio-[a-zA-Z0-9._-]+\.json$/
const SAFE_UPLOAD_NAME_RE = /^[a-z0-9][a-z0-9-_]{1,60}\.(jpg|jpeg|png|webp)$/

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
}

export const DEFAULT_DATA_PATH = (rootDir = process.cwd()) =>
  path.resolve(rootDir, 'src/data/portfolioData.json')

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

  const rawDefault = fs.readFileSync(defaultJsonPath, 'utf8')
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
