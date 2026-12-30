import { ref, computed, watch } from 'vue'
import {
  getBasePortfolioSnapshot,
  applyLivePortfolioData,
  applyPortfolioPreview,
  resetPortfolioPreview
} from '../data/portfolioData.js'
import {
  DATA_KEYS,
  validatePortfolioData,
  sanitizePortfolioText,
  countEmDashes
} from '../data/portfolioValidator.js'

const DRAFT_STORAGE_KEY = 'portfolio_admin_draft_v1'
const MAX_SAVE_PAYLOAD_BYTES = 4_000_000

const cloneDeep = (value) => JSON.parse(JSON.stringify(value))

const authState = ref('loading') // 'loading' | 'unauthenticated' | 'authenticated'
const apiAvailable = ref(true)
const apiConfigured = ref(true)
const storageMode = ref('disk')
const storageWritable = ref(true)
const missingEnv = ref([])
const authError = ref('')

const isLoadingContent = ref(false)
const contentError = ref('')
const isSaving = ref(false)
const isRestoring = ref(false)
const saveError = ref('')
const saveSuccessMessage = ref('')
const lastSavedAt = ref(null)
const backupsCount = ref(0)

const baseData = ref(getBasePortfolioSnapshot())
const draft = ref(getBasePortfolioSnapshot())
const pendingImages = ref({}) // path -> compressedImageObj
const hasLocalDraft = ref(false)
const initialized = ref(false)

const saveDraftToStorage = () => {
  try {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        draft: draft.value,
        savedAt: new Date().toISOString()
      })
    )
    hasLocalDraft.value = true
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

const loadDraftFromStorage = () => {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.draft === 'object' && parsed.draft !== null) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

const clearDraftStorage = () => {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore errors
  }
  hasLocalDraft.value = false
}

const isJsonResponse = (res) => (res.headers.get('content-type') || '').includes('application/json')

let saveTimer = null
const scheduleDraftSave = () => {
  if (!initialized.value) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const changed = JSON.stringify(draft.value) !== JSON.stringify(baseData.value)
    if (changed) {
      saveDraftToStorage()
    } else {
      clearDraftStorage()
    }
  }, 250)
}

watch(draft, scheduleDraftSave, { deep: true })

export const useAdminStore = () => {
  const validation = computed(() => validatePortfolioData(draft.value))
  const emDashCount = computed(() => countEmDashes(draft.value))

  const changedSections = computed(() => {
    const sections = []
    for (const key of DATA_KEYS) {
      if (JSON.stringify(draft.value?.[key]) !== JSON.stringify(baseData.value?.[key])) {
        sections.push(key)
      }
    }
    return sections
  })

  const activePendingImages = computed(() => {
    const rawJson = JSON.stringify(draft.value)
    return Object.values(pendingImages.value).filter((img) => rawJson.includes(img.path))
  })

  const hasChanges = computed(() => changedSections.value.length > 0 || activePendingImages.value.length > 0)

  const estimatedPayloadBytes = computed(() => {
    const payload = JSON.stringify({
      data: draft.value,
      images: activePendingImages.value.map((img) => ({
        filename: img.filename,
        mimeType: img.mimeType,
        base64: img.base64
      }))
    })
    return new Blob([payload]).size
  })

  const isPayloadTooLarge = computed(() => estimatedPayloadBytes.value > MAX_SAVE_PAYLOAD_BYTES)

  const restoreDraftIfMatches = () => {
    const saved = loadDraftFromStorage()
    if (!saved) return
    if (JSON.stringify(saved.draft) !== JSON.stringify(baseData.value)) {
      draft.value = cloneDeep(saved.draft)
      hasLocalDraft.value = true
    } else {
      clearDraftStorage()
    }
  }

  const checkAuth = async () => {
    if (initialized.value && authState.value !== 'loading') return
    authState.value = 'loading'
    authError.value = ''

    try {
      const res = await fetch('/api/admin/auth', { credentials: 'same-origin' })
      if (!isJsonResponse(res)) {
        apiAvailable.value = false
        authState.value = 'unauthenticated'
        initialized.value = true
        return
      }

      const data = await res.json()
      apiAvailable.value = true
      apiConfigured.value = data.configured !== false
      storageMode.value = data.storageMode || 'disk'
      storageWritable.value = data.storageWritable !== false
      missingEnv.value = Array.isArray(data.missing) ? data.missing : []
      backupsCount.value = Number(data.backupsCount) || 0

      if (data.authenticated) {
        authState.value = 'authenticated'
        await loadContent({ keepLocalDraft: true })
      } else {
        authState.value = 'unauthenticated'
      }
    } catch {
      apiAvailable.value = false
      authState.value = 'unauthenticated'
    } finally {
      initialized.value = true
    }
  }

  const login = async (password) => {
    authError.value = ''
    if (!password || !password.trim()) {
      authError.value = 'Masukkan passphrase admin terlebih dahulu.'
      return false
    }

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })

      if (!isJsonResponse(res)) {
        apiAvailable.value = false
        authError.value = 'API server tidak aktif. Jalankan dengan npm run dev, vercel dev, atau npm start.'
        return false
      }

      const data = await res.json()
      if (!res.ok) {
        authError.value = data.error || 'Gagal login.'
        if (Array.isArray(data.missing)) {
          missingEnv.value = data.missing
          apiConfigured.value = false
        }
        return false
      }

      authState.value = 'authenticated'
      await loadContent({ keepLocalDraft: true })
      return true
    } catch {
      authError.value = 'Tidak dapat terhubung ke server autentikasi.'
      return false
    }
  }

  const logout = async () => {
    if (authState.value === 'authenticated') {
      try {
        await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'same-origin' })
      } catch {
        // Ignore network errors on logout
      }
    }
    resetPortfolioPreview()
    pendingImages.value = {}
    saveSuccessMessage.value = ''
    saveError.value = ''
    authState.value = 'unauthenticated'
  }

  const loadContent = async ({ keepLocalDraft = false } = {}) => {
    if (authState.value !== 'authenticated') return false
    isLoadingContent.value = true
    contentError.value = ''

    try {
      const res = await fetch('/api/admin/content', {
        credentials: 'same-origin',
        cache: 'no-store'
      })

      if (res.status === 401) {
        authState.value = 'unauthenticated'
        authError.value = 'Sesi berakhir. Silakan login kembali.'
        return false
      }

      if (!isJsonResponse(res)) {
        contentError.value = 'Respons server tidak valid.'
        return false
      }

      const payload = await res.json()
      if (!res.ok) {
        contentError.value = payload.error || 'Gagal memuat data portofolio.'
        return false
      }

      baseData.value = cloneDeep(payload.data)
      draft.value = cloneDeep(payload.data)
      lastSavedAt.value = payload.updatedAt || null
      backupsCount.value = Number(payload.backupsCount) || 0
      pendingImages.value = {}
      clearDraftStorage()
      applyLivePortfolioData(payload.data)

      if (keepLocalDraft) {
        restoreDraftIfMatches()
      }
      return true
    } catch {
      contentError.value = 'Gagal menghubungi endpoint konten.'
      return false
    } finally {
      isLoadingContent.value = false
    }
  }

  const saveContent = async () => {
    saveError.value = ''
    saveSuccessMessage.value = ''

    if (authState.value !== 'authenticated') {
      saveError.value = 'Silakan login terlebih dahulu.'
      return false
    }

    if (!storageWritable.value) {
      saveError.value =
        'Storage Vercel Blob belum terhubung. Hubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN) di dashboard Vercel agar perubahan bisa disimpan.'
      return false
    }

    if (!validation.value.valid) {
      saveError.value = `Perbaiki ${validation.value.errors.length} masalah validasi sebelum menyimpan.`
      return false
    }

    if (isPayloadTooLarge.value) {
      saveError.value = 'Total ukuran payload melebihi batas 4 MB. Kurangi jumlah gambar baru per simpan.'
      return false
    }

    isSaving.value = true
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: draft.value,
          images: activePendingImages.value.map((img) => ({
            filename: img.filename,
            mimeType: img.mimeType,
            base64: img.base64
          }))
        })
      })

      const payload = await res.json().catch(() => ({}))
      if (res.status === 401) {
        authState.value = 'unauthenticated'
        saveError.value = 'Sesi berakhir. Login kembali untuk menyimpan.'
        return false
      }
      if (!res.ok) {
        saveError.value = payload.error || 'Gagal menyimpan perubahan.'
        return false
      }

      baseData.value = cloneDeep(draft.value)
      lastSavedAt.value = payload.updatedAt || new Date().toISOString()
      backupsCount.value = Number(payload.backupsCount) || backupsCount.value
      pendingImages.value = {}
      clearDraftStorage()
      applyLivePortfolioData(draft.value)
      resetPortfolioPreview()
      saveSuccessMessage.value = 'Perubahan tersimpan dan langsung tayang.'
      return true
    } catch {
      saveError.value = 'Koneksi terputus saat menyimpan perubahan.'
      return false
    } finally {
      isSaving.value = false
    }
  }

  const restoreBackup = async () => {
    saveError.value = ''
    saveSuccessMessage.value = ''
    if (authState.value !== 'authenticated') return false

    isRestoring.value = true
    try {
      const res = await fetch('/api/admin/restore', {
        method: 'POST',
        credentials: 'same-origin'
      })
      const payload = await res.json().catch(() => ({}))
      if (res.status === 401) {
        authState.value = 'unauthenticated'
        saveError.value = 'Sesi berakhir. Login kembali untuk memulihkan backup.'
        return false
      }
      if (!res.ok) {
        saveError.value = payload.error || 'Gagal memulihkan versi sebelumnya.'
        return false
      }

      baseData.value = cloneDeep(payload.data)
      draft.value = cloneDeep(payload.data)
      lastSavedAt.value = payload.updatedAt || null
      backupsCount.value = Number(payload.backupsCount) || 0
      pendingImages.value = {}
      clearDraftStorage()
      applyLivePortfolioData(payload.data)
      resetPortfolioPreview()
      saveSuccessMessage.value = 'Versi sebelumnya berhasil dipulihkan dan langsung tayang.'
      return true
    } catch {
      saveError.value = 'Koneksi terputus saat memulihkan backup.'
      return false
    } finally {
      isRestoring.value = false
    }
  }

  const discardDraft = () => {
    draft.value = cloneDeep(baseData.value)
    pendingImages.value = {}
    saveError.value = ''
    saveSuccessMessage.value = ''
    clearDraftStorage()
    resetPortfolioPreview()
  }

  const registerPendingImage = (compressedObj) => {
    pendingImages.value = {
      ...pendingImages.value,
      [compressedObj.path]: compressedObj
    }
    saveDraftToStorage()
  }

  const resolvePreviewImageUrl = (src) => {
    if (!src) return ''
    return pendingImages.value[src]?.dataUrl || src
  }

  const fixEmDashes = () => {
    draft.value = sanitizePortfolioText(draft.value)
  }

  const startPreview = () => {
    const dataUrlMap = {}
    for (const [path, img] of Object.entries(pendingImages.value)) {
      dataUrlMap[path] = img.dataUrl
    }
    applyPortfolioPreview(draft.value, dataUrlMap)
  }

  return {
    authState,
    apiAvailable,
    apiConfigured,
    storageMode,
    storageWritable,
    missingEnv,
    authError,
    isLoadingContent,
    contentError,
    isSaving,
    isRestoring,
    saveError,
    saveSuccessMessage,
    lastSavedAt,
    backupsCount,
    draft,
    baseData,
    pendingImages,
    hasLocalDraft,
    validation,
    emDashCount,
    changedSections,
    activePendingImages,
    hasChanges,
    estimatedPayloadBytes,
    isPayloadTooLarge,
    checkAuth,
    login,
    logout,
    loadContent,
    saveContent,
    restoreBackup,
    discardDraft,
    registerPendingImage,
    resolvePreviewImageUrl,
    fixEmDashes,
    startPreview
  }
}
