import { parseSpotifyUrl } from '../utils/spotify.js'

export const DATA_KEYS = [
  'profileData',
  'experiencesData',
  'projectCategories',
  'projectsData',
  'educationData',
  'certificationCategories',
  'certificationsData',
  'testScoresData',
  'languagesData',
  'marqueeStack',
  'skillsData'
]

export const ALLOWED_MARQUEE_TONES = ['emerald', 'amber', 'teal', 'cyan']
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_BYTES = 900 * 1024
export const MIN_IMAGE_BYTES = 1024
export const MAX_IMAGES_PER_PUBLISH = 10

const EM_DASH_CHAR = '\u2014'
const EM_DASH_RE = /\u2014/g
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /(?:\+62|62|0)8\d{8,12}\b/
const PHONE_FIELD_RE = /^[+\d][\d\s-]{7,20}$/
const NIM_RE = /\bNIM\s*[:#-]?\s*\d{6,}\b/i
const GDRIVE_FOLDER_RE = new RegExp('drive\\.google\\.com/drive/folders/', 'i')
const SAFE_FILENAME_RE = /^[a-z0-9][a-z0-9-_]{1,60}\.(jpg|jpeg|png|webp)$/
const JS_URL_RE = /^\s*javascript:/i

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0
const isValidHttpsUrl = (value) => typeof value === 'string' && /^https:\/\/\S+/i.test(value.trim())
const isValidImageRef = (value) => {
  if (!isNonEmptyString(value)) return false
  const trimmed = value.trim()
  if ((trimmed.startsWith('/images/') || trimmed.startsWith('/uploads/')) && !trimmed.includes('..')) {
    return true
  }
  return /^https:\/\/\S+/i.test(trimmed)
}

export const sanitizePortfolioText = (input) => {
  if (typeof input === 'string') {
    return input.replace(EM_DASH_RE, ' - ')
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizePortfolioText(item))
  }
  if (isPlainObject(input)) {
    const out = {}
    for (const [key, value] of Object.entries(input)) {
      out[key] = sanitizePortfolioText(value)
    }
    return out
  }
  return input
}

export const countEmDashes = (input) => {
  if (typeof input === 'string') {
    const matches = input.match(EM_DASH_RE)
    return matches ? matches.length : 0
  }
  if (Array.isArray(input)) {
    return input.reduce((sum, item) => sum + countEmDashes(item), 0)
  }
  if (isPlainObject(input)) {
    return Object.values(input).reduce((sum, value) => sum + countEmDashes(value), 0)
  }
  return 0
}

const checkStringsRecursively = (value, path, errors) => {
  if (typeof value === 'string') {
    if (value.includes(EM_DASH_CHAR)) {
      errors.push({ path, message: 'Tidak boleh menggunakan karakter em-dash. Gunakan tanda hubung biasa (-).' })
    }
    if (path !== 'profileData.phone' && PHONE_RE.test(value)) {
      errors.push({ path, message: 'Terdeteksi pola nomor telepon pribadi yang tidak boleh dipublikasikan.' })
    }
    if (NIM_RE.test(value)) {
      errors.push({ path, message: 'Terdeteksi pola NIM yang tidak boleh dipublikasikan.' })
    }
    if (GDRIVE_FOLDER_RE.test(value)) {
      errors.push({ path, message: 'Tautan folder Google Drive tidak diizinkan. Gunakan tautan file spesifik.' })
    }
    if (JS_URL_RE.test(value)) {
      errors.push({ path, message: 'Protokol javascript: tidak diizinkan.' })
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => checkStringsRecursively(item, `${path}[${index}]`, errors))
    return
  }
  if (isPlainObject(value)) {
    for (const [key, nested] of Object.entries(value)) {
      checkStringsRecursively(nested, `${path}.${key}`, errors)
    }
  }
}

const checkUniqueIds = (items, path, errors) => {
  const seen = new Set()
  items.forEach((item, index) => {
    const id = item?.id
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) {
      errors.push({ path: `${path}[${index}].id`, message: 'ID harus berupa bilangan bulat positif.' })
      return
    }
    if (seen.has(id)) {
      errors.push({ path: `${path}[${index}].id`, message: `ID duplikat (${id}).` })
      return
    }
    seen.add(id)
  })
}

const checkOptionalUrl = (value, path, errors) => {
  if (value === undefined || value === null || value === '') return
  if (typeof value !== 'string') {
    errors.push({ path, message: 'URL harus berupa teks.' })
    return
  }
  if (!isValidHttpsUrl(value)) {
    errors.push({ path, message: 'URL harus diawali https://.' })
  }
}

export const validatePortfolioData = (data) => {
  const errors = []

  if (!isPlainObject(data)) {
    return { valid: false, errors: [{ path: 'root', message: 'Data portofolio harus berupa objek JSON.' }] }
  }

  for (const key of DATA_KEYS) {
    if (!(key in data)) {
      errors.push({ path: key, message: `Bagian wajib '${key}' tidak ditemukan.` })
    }
  }

  // Recursive privacy & antislop string checks
  for (const key of DATA_KEYS) {
    if (key in data) {
      checkStringsRecursively(data[key], key, errors)
    }
  }

  // profileData
  const profile = data.profileData
  if (!isPlainObject(profile)) {
    errors.push({ path: 'profileData', message: 'profileData harus berupa objek.' })
  } else {
    for (const field of ['name', 'initials', 'title', 'bio']) {
      if (!isNonEmptyString(profile[field])) {
        errors.push({ path: `profileData.${field}`, message: `Field '${field}' wajib diisi.` })
      }
    }
    if (!isNonEmptyString(profile.email) || !EMAIL_RE.test(profile.email.trim())) {
      errors.push({ path: 'profileData.email', message: 'Format email profil tidak valid.' })
    }
    if (profile.phone !== undefined && profile.phone !== null && profile.phone !== '') {
      if (typeof profile.phone !== 'string' || !PHONE_FIELD_RE.test(profile.phone.trim())) {
        errors.push({
          path: 'profileData.phone',
          message: 'Format nomor telepon CV tidak valid (8-21 karakter, angka/spasi/tanda + atau -).'
        })
      }
    }
    if (!isValidImageRef(profile.avatar)) {
      errors.push({ path: 'profileData.avatar', message: 'Avatar harus diawali /images/, /uploads/, atau https://.' })
    }
    if (!Array.isArray(profile.roles) || profile.roles.length < 1 || profile.roles.some((r) => !isNonEmptyString(r))) {
      errors.push({ path: 'profileData.roles', message: 'Minimal harus ada 1 peran aktif yang tidak kosong.' })
    }
    if (!Array.isArray(profile.summaryHighlights)) {
      errors.push({ path: 'profileData.summaryHighlights', message: 'summaryHighlights harus berupa array.' })
    } else {
      profile.summaryHighlights.forEach((item, index) => {
        if (!isPlainObject(item) || !isNonEmptyString(item.label) || !isNonEmptyString(item.value)) {
          errors.push({ path: `profileData.summaryHighlights[${index}]`, message: 'Label dan nilai highlight wajib diisi.' })
        }
      })
    }
    checkOptionalUrl(profile.linkedin, 'profileData.linkedin', errors)
    checkOptionalUrl(profile.github, 'profileData.github', errors)
    checkOptionalUrl(profile.credly, 'profileData.credly', errors)
    checkOptionalUrl(profile.spotifyUrl, 'profileData.spotifyUrl', errors)
    if (
      isNonEmptyString(profile.spotifyUrl) &&
      isValidHttpsUrl(profile.spotifyUrl) &&
      !parseSpotifyUrl(profile.spotifyUrl).valid
    ) {
      errors.push({
        path: 'profileData.spotifyUrl',
        message: 'URL Spotify harus tautan playlist, track, album, atau episode open.spotify.com yang valid.'
      })
    }
  }

  // projectCategories
  const projCats = data.projectCategories
  const validProjCatIds = new Set()
  if (!Array.isArray(projCats) || projCats.length < 2) {
    errors.push({ path: 'projectCategories', message: 'Minimal harus ada 2 kategori proyek termasuk all.' })
  } else {
    projCats.forEach((cat, index) => {
      if (!isPlainObject(cat) || !isNonEmptyString(cat.id) || !isNonEmptyString(cat.label)) {
        errors.push({ path: `projectCategories[${index}]`, message: 'ID dan label kategori proyek wajib diisi.' })
        return
      }
      if (cat.id !== 'all') validProjCatIds.add(cat.id)
    })
    if (!projCats.some((c) => c?.id === 'all')) {
      errors.push({ path: 'projectCategories', message: "Kategori proyek harus menyertakan id 'all'." })
    }
  }

  // projectsData
  const projects = data.projectsData
  if (!Array.isArray(projects) || projects.length < 1) {
    errors.push({ path: 'projectsData', message: 'Minimal harus ada 1 proyek.' })
  } else {
    checkUniqueIds(projects, 'projectsData', errors)
    projects.forEach((proj, index) => {
      const p = `projectsData[${index}]`
      if (!isPlainObject(proj)) {
        errors.push({ path: p, message: 'Item proyek harus berupa objek.' })
        return
      }
      for (const field of ['title', 'category', 'categoryLabel', 'imageAlt', 'summary', 'problemSolved']) {
        if (!isNonEmptyString(proj[field])) {
          errors.push({ path: `${p}.${field}`, message: `Field '${field}' proyek wajib diisi.` })
        }
      }
      if (isNonEmptyString(proj.category) && validProjCatIds.size > 0 && !validProjCatIds.has(proj.category)) {
        errors.push({ path: `${p}.category`, message: `Kategori proyek '${proj.category}' tidak terdaftar.` })
      }
      if (!isValidImageRef(proj.image)) {
        errors.push({ path: `${p}.image`, message: 'Gambar proyek harus diawali /images/, /uploads/, atau https://.' })
      }
      if (!Array.isArray(proj.techStack) || proj.techStack.some((t) => !isNonEmptyString(t))) {
        errors.push({ path: `${p}.techStack`, message: 'techStack harus berupa array teks yang tidak kosong.' })
      }
      if (!Array.isArray(proj.features) || proj.features.some((f) => !isNonEmptyString(f))) {
        errors.push({ path: `${p}.features`, message: 'features harus berupa array teks yang tidak kosong.' })
      }
      checkOptionalUrl(proj.githubUrl, `${p}.githubUrl`, errors)
      checkOptionalUrl(proj.demoUrl, `${p}.demoUrl`, errors)
      checkOptionalUrl(proj.referenceUrl, `${p}.referenceUrl`, errors)
    })
  }

  // experiencesData
  const experiences = data.experiencesData
  if (!Array.isArray(experiences) || experiences.length < 1) {
    errors.push({ path: 'experiencesData', message: 'Minimal harus ada 1 data pengalaman.' })
  } else {
    checkUniqueIds(experiences, 'experiencesData', errors)
    experiences.forEach((exp, index) => {
      const p = `experiencesData[${index}]`
      if (!isPlainObject(exp)) {
        errors.push({ path: p, message: 'Item pengalaman harus berupa objek.' })
        return
      }
      for (const field of ['role', 'company', 'period', 'description']) {
        if (!isNonEmptyString(exp[field])) {
          errors.push({ path: `${p}.${field}`, message: `Field '${field}' pengalaman wajib diisi.` })
        }
      }
      if (!Array.isArray(exp.achievements) || exp.achievements.some((a) => !isNonEmptyString(a))) {
        errors.push({ path: `${p}.achievements`, message: 'achievements harus berupa array teks yang tidak kosong.' })
      }
      if (!Array.isArray(exp.techStack) || exp.techStack.some((t) => !isNonEmptyString(t))) {
        errors.push({ path: `${p}.techStack`, message: 'techStack pengalaman harus berupa array teks yang tidak kosong.' })
      }
      checkOptionalUrl(exp.referenceUrl, `${p}.referenceUrl`, errors)
    })
  }

  // educationData
  const education = data.educationData
  if (!Array.isArray(education) || education.length < 1) {
    errors.push({ path: 'educationData', message: 'Minimal harus ada 1 data pendidikan.' })
  } else {
    checkUniqueIds(education, 'educationData', errors)
    education.forEach((edu, index) => {
      const p = `educationData[${index}]`
      if (!isPlainObject(edu)) {
        errors.push({ path: p, message: 'Item pendidikan harus berupa objek.' })
        return
      }
      for (const field of ['school', 'degree', 'period']) {
        if (!isNonEmptyString(edu[field])) {
          errors.push({ path: `${p}.${field}`, message: `Field '${field}' pendidikan wajib diisi.` })
        }
      }
    })
  }

  // certificationCategories
  const certCats = data.certificationCategories
  const validCertCatIds = new Set()
  if (!Array.isArray(certCats) || certCats.length < 2) {
    errors.push({ path: 'certificationCategories', message: 'Minimal harus ada 2 kategori sertifikasi termasuk featured.' })
  } else {
    certCats.forEach((cat, index) => {
      if (!isPlainObject(cat) || !isNonEmptyString(cat.id) || !isNonEmptyString(cat.label)) {
        errors.push({ path: `certificationCategories[${index}]`, message: 'ID dan label kategori sertifikasi wajib diisi.' })
        return
      }
      if (cat.id !== 'featured') validCertCatIds.add(cat.id)
    })
    if (!certCats.some((c) => c?.id === 'featured')) {
      errors.push({ path: 'certificationCategories', message: "Kategori sertifikasi harus menyertakan id 'featured'." })
    }
  }

  // certificationsData
  const certs = data.certificationsData
  if (!Array.isArray(certs) || certs.length < 1) {
    errors.push({ path: 'certificationsData', message: 'Minimal harus ada 1 data sertifikasi.' })
  } else {
    checkUniqueIds(certs, 'certificationsData', errors)
    certs.forEach((cert, index) => {
      const p = `certificationsData[${index}]`
      if (!isPlainObject(cert)) {
        errors.push({ path: p, message: 'Item sertifikasi harus berupa objek.' })
        return
      }
      for (const field of ['name', 'issuer', 'date', 'category']) {
        if (!isNonEmptyString(cert[field])) {
          errors.push({ path: `${p}.${field}`, message: `Field '${field}' sertifikasi wajib diisi.` })
        }
      }
      if (isNonEmptyString(cert.category) && validCertCatIds.size > 0 && !validCertCatIds.has(cert.category)) {
        errors.push({ path: `${p}.category`, message: `Kategori sertifikasi '${cert.category}' tidak terdaftar.` })
      }
      if (!isValidHttpsUrl(cert.url)) {
        errors.push({ path: `${p}.url`, message: 'URL sertifikasi wajib diisi dan diawali https://.' })
      }
    })
  }

  // testScoresData
  const scores = data.testScoresData
  if (!Array.isArray(scores)) {
    errors.push({ path: 'testScoresData', message: 'testScoresData harus berupa array.' })
  } else {
    checkUniqueIds(scores, 'testScoresData', errors)
    scores.forEach((item, index) => {
      const p = `testScoresData[${index}]`
      if (!isPlainObject(item)) {
        errors.push({ path: p, message: 'Item skor tes harus berupa objek.' })
        return
      }
      for (const field of ['name', 'score', 'date']) {
        if (!isNonEmptyString(item[field])) {
          errors.push({ path: `${p}.${field}`, message: `Field '${field}' skor tes wajib diisi.` })
        }
      }
    })
  }

  // languagesData
  const langs = data.languagesData
  if (!Array.isArray(langs) || langs.length < 1) {
    errors.push({ path: 'languagesData', message: 'Minimal harus ada 1 data bahasa.' })
  } else {
    langs.forEach((lang, index) => {
      if (!isPlainObject(lang) || !isNonEmptyString(lang.name) || !isNonEmptyString(lang.level)) {
        errors.push({ path: `languagesData[${index}]`, message: 'Nama dan tingkat bahasa wajib diisi.' })
      }
    })
  }

  // marqueeStack
  const marquee = data.marqueeStack
  if (!Array.isArray(marquee) || marquee.length < 1) {
    errors.push({ path: 'marqueeStack', message: 'Minimal harus ada 1 item marqueeStack.' })
  } else {
    marquee.forEach((item, index) => {
      const p = `marqueeStack[${index}]`
      if (!isPlainObject(item) || !isNonEmptyString(item.name) || !isNonEmptyString(item.tag)) {
        errors.push({ path: p, message: 'Nama dan tag marqueeStack wajib diisi.' })
        return
      }
      if (!ALLOWED_MARQUEE_TONES.includes(item.tone)) {
        errors.push({ path: `${p}.tone`, message: `Tone '${item.tone}' harus salah satu dari: ${ALLOWED_MARQUEE_TONES.join(', ')}.` })
      }
    })
  }

  // skillsData
  const skills = data.skillsData
  if (!Array.isArray(skills) || skills.length < 1) {
    errors.push({ path: 'skillsData', message: 'Minimal harus ada 1 kategori keahlian.' })
  } else {
    skills.forEach((group, index) => {
      const p = `skillsData[${index}]`
      if (!isPlainObject(group) || !isNonEmptyString(group.category)) {
        errors.push({ path: `${p}.category`, message: 'Nama kategori keahlian wajib diisi.' })
        return
      }
      if (!Array.isArray(group.items) || group.items.length < 1) {
        errors.push({ path: `${p}.items`, message: 'Setiap kategori keahlian minimal memiliki 1 item.' })
        return
      }
      group.items.forEach((item, itemIdx) => {
        const ip = `${p}.items[${itemIdx}]`
        if (!isPlainObject(item) || !isNonEmptyString(item.name) || !isNonEmptyString(item.level) || !isNonEmptyString(item.detail)) {
          errors.push({ path: ip, message: 'Nama, level, dan detail keahlian wajib diisi.' })
        }
      })
    })
  }

  return { valid: errors.length === 0, errors }
}

const decodeBase64Bytes = (base64) => {
  if (typeof base64 !== 'string' || !base64.trim()) return null
  const clean = base64.replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return null
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(clean, 'base64'))
  }
  const binary = atob(clean)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

const hasValidMagicBytes = (bytes, mimeType) => {
  if (!bytes || bytes.length < 12) return false
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    )
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    )
  }
  return false
}

export const validateImageUpload = (img) => {
  if (!isPlainObject(img)) {
    return { valid: false, message: 'Payload gambar harus berupa objek.' }
  }
  const { filename, base64, mimeType } = img
  if (typeof filename !== 'string' || !SAFE_FILENAME_RE.test(filename)) {
    return { valid: false, message: `Nama file gambar tidak valid: '${filename}'. Gunakan huruf kecil, angka, '-', '_' dan ekstensi jpg/jpeg/png/webp.` }
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType)) {
    return { valid: false, message: `Tipe MIME gambar tidak didukung: '${mimeType}'.` }
  }
  const bytes = decodeBase64Bytes(base64)
  if (!bytes) {
    return { valid: false, message: `Data base64 gambar '${filename}' tidak valid.` }
  }
  if (bytes.byteLength < MIN_IMAGE_BYTES) {
    return { valid: false, message: `Ukuran gambar '${filename}' terlalu kecil (< 1 KB).` }
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    return { valid: false, message: `Ukuran gambar '${filename}' melebihi batas 900 KB.` }
  }
  if (!hasValidMagicBytes(bytes, mimeType)) {
    return { valid: false, message: `Isi file '${filename}' tidak cocok dengan tipe ${mimeType}.` }
  }
  return { valid: true, sizeBytes: bytes.byteLength }
}
