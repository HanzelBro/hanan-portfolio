import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from '../../data/portfolioValidator.js'

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
}

export const slugifyFilename = (rawName = 'image', ext = 'webp', prefix = '') => {
  const base = String(rawName)
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  const cleanPrefix = String(prefix)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 14)
  const stamp = Date.now().toString(36).slice(-5)
  const parts = [cleanPrefix, base || 'img', stamp].filter(Boolean)
  const stem = parts.join('-').slice(0, 56).replace(/-+$/g, '')
  return `${stem}.${ext}`
}

const dataUrlToBase64 = (dataUrl) => {
  const comma = dataUrl.indexOf(',')
  return comma === -1 ? '' : dataUrl.slice(comma + 1)
}

const estimateBytesFromBase64 = (base64) => {
  const len = base64.length
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((len * 3) / 4) - padding)
}

const loadImageElement = (file) =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Gagal membaca file gambar.'))
    }
    img.src = objectUrl
  })

const encodeCanvas = (canvas, mimeType, quality) => {
  const dataUrl = canvas.toDataURL(mimeType, quality)
  const matched = dataUrl.match(/^data:([^;]+);base64,/)
  const actualMime = matched ? matched[1] : mimeType
  const base64 = dataUrlToBase64(dataUrl)
  return {
    dataUrl,
    base64,
    mimeType: actualMime,
    sizeBytes: estimateBytesFromBase64(base64)
  }
}

export const compressImageFile = async (
  file,
  { maxDimension = 1600, initialQuality = 0.82, prefix = '' } = {}
) => {
  if (!file || !ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    throw new Error('Format gambar harus JPG, PNG, atau WebP.')
  }

  const img = await loadImageElement(file)
  const srcWidth = img.naturalWidth || img.width
  const srcHeight = img.naturalHeight || img.height
  if (!srcWidth || !srcHeight) {
    throw new Error('Dimensi gambar tidak valid.')
  }

  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight))
  let width = Math.max(1, Math.round(srcWidth * scale))
  let height = Math.max(1, Math.round(srcHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas browser tidak tersedia untuk kompresi gambar.')
  }
  ctx.drawImage(img, 0, 0, width, height)

  const qualitySteps = [initialQuality, 0.74, 0.65]
  let best = null

  for (const q of qualitySteps) {
    const webp = encodeCanvas(canvas, 'image/webp', q)
    const jpeg = encodeCanvas(canvas, 'image/jpeg', q)
    const candidate =
      webp.mimeType === 'image/webp' && webp.sizeBytes <= jpeg.sizeBytes ? webp : jpeg
    best = candidate
    if (candidate.sizeBytes <= MAX_IMAGE_BYTES) {
      break
    }
  }

  // Fallback downscale once if still above 900 KB
  if (best && best.sizeBytes > MAX_IMAGE_BYTES && Math.max(width, height) > 1200) {
    const ratio = 1200 / Math.max(width, height)
    width = Math.max(1, Math.round(width * ratio))
    height = Math.max(1, Math.round(height * ratio))
    canvas.width = width
    canvas.height = height
    ctx.drawImage(img, 0, 0, width, height)
    const webp = encodeCanvas(canvas, 'image/webp', 0.7)
    const jpeg = encodeCanvas(canvas, 'image/jpeg', 0.7)
    best = webp.mimeType === 'image/webp' && webp.sizeBytes <= jpeg.sizeBytes ? webp : jpeg
  }

  if (!best || !ALLOWED_IMAGE_MIME_TYPES.includes(best.mimeType)) {
    throw new Error('Gagal mengompresi gambar ke format WebP atau JPEG.')
  }

  if (best.sizeBytes > MAX_IMAGE_BYTES) {
    throw new Error('Gambar masih melebihi batas 900 KB setelah kompresi. Gunakan gambar lebih kecil.')
  }

  const ext = MIME_TO_EXT[best.mimeType] || 'jpg'
  const filename = slugifyFilename(file.name, ext, prefix)

  return {
    filename,
    path: `/uploads/${filename}`,
    mimeType: best.mimeType,
    base64: best.base64,
    dataUrl: best.dataUrl,
    sizeBytes: best.sizeBytes,
    width,
    height,
    originalSizeBytes: file.size || 0
  }
}

export const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
