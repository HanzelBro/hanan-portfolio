<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  Eye,
  EyeOff,
  Save,
  Undo2,
  RotateCcw,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Sun,
  Moon,
  ArrowLeft,
  Wrench,
  X,
  Lock
} from 'lucide-vue-next'
import './admin.css'
import { useAdminStore } from './useAdminStore.js'
import { formatBytes } from './utils/imageCompress.js'
import AdminProfileTab from './components/AdminProfileTab.vue'
import AdminProjectsTab from './components/AdminProjectsTab.vue'
import AdminTrackRecordTab from './components/AdminTrackRecordTab.vue'
import AdminSkillsTab from './components/AdminSkillsTab.vue'

const props = defineProps({
  currentTheme: { type: String, default: 'dark' }
})

const emit = defineEmits(['toggle-theme', 'preview', 'exit-admin'])

const store = useAdminStore()

const activeTab = ref('profil')
const passwordInput = ref('')
const showPassword = ref(false)
const isLoggingIn = ref(false)
const showErrors = ref(false)

const tabs = [
  { id: 'profil', label: 'Profil' },
  { id: 'proyek', label: 'Proyek' },
  { id: 'rekam-jejak', label: 'Rekam Jejak' },
  { id: 'keahlian', label: 'Keahlian & Stack' }
]

const isEditorReady = computed(() => store.authState.value === 'authenticated')

const canSave = computed(
  () =>
    store.storageWritable.value &&
    store.hasChanges.value &&
    store.validation.value.valid &&
    !store.isPayloadTooLarge.value &&
    !store.isSaving.value &&
    !store.isRestoring.value
)

const formattedSavedAt = computed(() => {
  if (!store.lastSavedAt.value) return ''
  try {
    return new Date(store.lastSavedAt.value).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
})

onMounted(() => {
  store.checkAuth()
})

const handleLogin = async () => {
  isLoggingIn.value = true
  try {
    await store.login(passwordInput.value)
    passwordInput.value = ''
  } finally {
    isLoggingIn.value = false
  }
}

const handlePreview = () => {
  store.startPreview()
  emit('preview')
}

const handleSave = async () => {
  if (!store.validation.value.valid) {
    showErrors.value = true
  }
  await store.saveContent()
}

const handleRestoreBackup = async () => {
  const ok = window.confirm('Pulihkan versi sebelumnya dari backup dan langsung tayangkan?')
  if (!ok) return
  await store.restoreBackup()
}

const handleDiscardDraft = () => {
  if (!window.confirm('Buang semua perubahan draft yang belum disimpan?')) return
  store.discardDraft()
}

const handleLogout = async () => {
  if (store.hasChanges.value) {
    const ok = window.confirm('Keluar dari editor? Draft teks tersimpan di browser ini, tapi gambar baru di memori akan hilang.')
    if (!ok) return
  }
  await store.logout()
}
</script>

<template>
  <div class="admin-shell">
    <!-- Loading -->
    <div v-if="store.authState.value === 'loading'" class="auth-center">
      <div class="admin-card auth-card">
        <p class="muted-line mono">Memeriksa sesi editor...</p>
      </div>
    </div>

    <!-- Login View -->
    <div v-else-if="!isEditorReady" class="auth-center">
      <div class="admin-card auth-card">
        <div class="auth-head">
          <div class="auth-icon-box">
            <Lock :size="18" :stroke-width="1.75" aria-hidden="true" />
          </div>
          <div>
            <h1 class="auth-title">Editor Konten Portofolio</h1>
            <p class="auth-sub">Akses khusus pemilik situs</p>
          </div>
        </div>

        <div v-if="!store.apiAvailable.value" class="notice-box notice-warn">
          <AlertTriangle :size="16" aria-hidden="true" />
          <div>
            <strong>API server tidak aktif.</strong>
            <p>Jalankan dengan <code>npm run dev</code>, <code>vercel dev</code> (lokal), atau <code>npm start</code> (VPS) agar editor dapat menyimpan langsung ke server.</p>
          </div>
        </div>

        <div v-else-if="!store.apiConfigured.value" class="notice-box notice-warn">
          <AlertTriangle :size="16" aria-hidden="true" />
          <div>
            <strong>Password admin belum diatur.</strong>
            <p>Buat file <code>.env</code> di root proyek (atau Environment Variables di Vercel) lalu isi <code>ADMIN_PASSWORD=password-anda</code>, kemudian restart server.</p>
          </div>
        </div>

        <div v-if="store.apiAvailable.value && !store.storageWritable.value" class="notice-box notice-warn">
          <AlertTriangle :size="16" aria-hidden="true" />
          <div>
            <strong>Storage Vercel Blob belum terhubung.</strong>
            <p>Hubungkan Vercel Blob (<code>BLOB_READ_WRITE_TOKEN</code>) di pengaturan proyek Vercel agar tombol Simpan &amp; Tayangkan dapat menyimpan perubahan secara permanen.</p>
          </div>
        </div>

        <form class="auth-form" @submit.prevent="handleLogin">
          <label class="admin-field">
            <span>Passphrase Admin</span>
            <div class="pw-wrap">
              <input
                v-model="passwordInput"
                :type="showPassword ? 'text' : 'password'"
                class="admin-input pw-input"
                autocomplete="current-password"
                :disabled="!store.apiAvailable.value || !store.apiConfigured.value || isLoggingIn"
              />
              <button
                type="button"
                class="pw-toggle"
                :aria-label="showPassword ? 'Sembunyikan passphrase' : 'Tampilkan passphrase'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
          </label>

          <p v-if="store.authError.value" class="notice-box notice-err">
            <AlertTriangle :size="15" aria-hidden="true" />
            <span>{{ store.authError.value }}</span>
          </p>

          <button
            type="submit"
            class="admin-btn admin-btn-primary auth-submit"
            :disabled="!store.apiAvailable.value || !store.apiConfigured.value || isLoggingIn"
          >
            <span>{{ isLoggingIn ? 'Memverifikasi...' : 'Masuk ke Editor' }}</span>
          </button>
        </form>

        <div class="auth-footer">
          <button type="button" class="admin-btn admin-btn-secondary" @click="emit('exit-admin')">
            <ArrowLeft :size="14" aria-hidden="true" />
            <span>Kembali ke Situs</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Authenticated Editor Shell -->
    <template v-else>
      <header class="admin-topbar">
        <div class="admin-topbar-inner">
          <div class="topbar-brand">
            <button type="button" class="admin-icon-btn" aria-label="Kembali ke situs publik" @click="emit('exit-admin')">
              <ArrowLeft :size="15" aria-hidden="true" />
            </button>
            <div>
              <h1 class="topbar-title">Editor Portofolio</h1>
              <div class="topbar-meta mono">
                <span v-if="store.hasChanges.value" class="dirty-pill">Ada perubahan</span>
                <span v-else class="clean-pill">Live</span>
                <span v-if="formattedSavedAt" class="saved-time">· {{ formattedSavedAt }}</span>
              </div>
            </div>
          </div>

          <div class="topbar-actions">
            <button
              type="button"
              class="admin-icon-btn"
              :aria-label="props.currentTheme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'"
              @click="emit('toggle-theme', $event)"
            >
              <Sun v-if="props.currentTheme === 'dark'" :size="15" aria-hidden="true" />
              <Moon v-else :size="15" aria-hidden="true" />
            </button>
            <button type="button" class="admin-btn admin-btn-secondary" @click="handlePreview">
              <Eye :size="14" aria-hidden="true" />
              <span class="hide-sm">Pratinjau Live</span>
            </button>
            <button
              v-if="store.backupsCount.value > 0"
              type="button"
              class="admin-btn admin-btn-secondary"
              :disabled="store.isRestoring.value || store.isSaving.value"
              @click="handleRestoreBackup"
            >
              <Undo2 :size="14" aria-hidden="true" />
              <span class="hide-sm">{{ store.isRestoring.value ? 'Memulihkan...' : 'Undo Simpan' }}</span>
            </button>
            <button
              type="button"
              class="admin-btn admin-btn-secondary"
              :disabled="!store.hasChanges.value || store.isSaving.value"
              @click="handleDiscardDraft"
            >
              <RotateCcw :size="14" aria-hidden="true" />
              <span class="hide-sm">Reset Draft</span>
            </button>
            <button
              type="button"
              class="admin-btn admin-btn-primary"
              :disabled="!canSave"
              @click="handleSave"
            >
              <Save :size="14" aria-hidden="true" />
              <span>{{ store.isSaving.value ? 'Menyimpan...' : 'Simpan & Tayangkan' }}</span>
            </button>
            <button type="button" class="admin-icon-btn" aria-label="Keluar dari editor" @click="handleLogout">
              <LogOut :size="15" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main class="admin-main">
        <div v-if="!store.storageWritable.value" class="notice-box notice-warn">
          <AlertTriangle :size="16" aria-hidden="true" />
          <div>
            <strong>Storage Vercel Blob belum terhubung.</strong>
            <p>Hubungkan Vercel Blob (<code>BLOB_READ_WRITE_TOKEN</code>) di pengaturan proyek Vercel agar tombol Simpan &amp; Tayangkan dapat menyimpan perubahan secara permanen.</p>
          </div>
        </div>

        <!-- Save success feedback -->
        <div v-if="store.saveSuccessMessage.value" class="notice-box notice-ok notice-dismissible">
          <div class="notice-content">
            <CheckCircle2 :size="16" aria-hidden="true" />
            <span>{{ store.saveSuccessMessage.value }}</span>
          </div>
          <button
            type="button"
            class="notice-close"
            aria-label="Tutup pesan"
            @click="store.saveSuccessMessage.value = ''"
          >
            <X :size="14" aria-hidden="true" />
          </button>
        </div>

        <!-- Errors -->
        <p v-if="store.contentError.value" class="notice-box notice-err">
          <AlertTriangle :size="16" aria-hidden="true" />
          <span>{{ store.contentError.value }}</span>
        </p>

        <p v-if="store.saveError.value" class="notice-box notice-err">
          <AlertTriangle :size="16" aria-hidden="true" />
          <span>{{ store.saveError.value }}</span>
        </p>

        <!-- Validation summary strip -->
        <div
          v-if="!store.validation.value.valid || store.emDashCount.value > 0"
          class="validation-strip"
        >
          <div class="validation-strip-head">
            <div class="validation-status">
              <AlertTriangle :size="16" aria-hidden="true" />
              <span>{{ store.validation.value.errors.length }} masalah validasi perlu diperbaiki sebelum menyimpan</span>
            </div>
            <div class="validation-actions">
              <button
                v-if="store.emDashCount.value > 0"
                type="button"
                class="admin-btn admin-btn-secondary"
                @click="store.fixEmDashes()"
              >
                <Wrench :size="14" aria-hidden="true" />
                <span>Rapikan Em-Dash ({{ store.emDashCount.value }})</span>
              </button>
              <button type="button" class="admin-btn admin-btn-secondary" @click="showErrors = !showErrors">
                <span>{{ showErrors ? 'Sembunyikan' : 'Lihat Detail' }}</span>
              </button>
            </div>
          </div>
          <ul v-if="showErrors" class="validation-list mono">
            <li v-for="(err, idx) in store.validation.value.errors" :key="'err-' + idx">
              <strong>{{ err.path }}</strong>: {{ err.message }}
            </li>
          </ul>
        </div>

        <div v-else class="validation-ok-strip">
          <CheckCircle2 :size="15" aria-hidden="true" />
          <span>Validasi schema, privasi, dan aturan teks lulus.</span>
          <span v-if="store.activePendingImages.value.length > 0" class="mono">
            · {{ store.activePendingImages.value.length }} gambar baru ({{ formatBytes(store.estimatedPayloadBytes.value) }} / 4 MB)
          </span>
        </div>

        <p v-if="store.isPayloadTooLarge.value" class="notice-box notice-err">
          <AlertTriangle :size="16" aria-hidden="true" />
          <span>Ukuran payload ({{ formatBytes(store.estimatedPayloadBytes.value) }}) melebihi batas 4 MB. Simpan bertahap dengan lebih sedikit gambar.</span>
        </p>

        <!-- Tabs -->
        <nav class="admin-tabs" role="tablist" aria-label="Bagian konten portofolio">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :class="['admin-tab', { active: activeTab === tab.id }]"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </nav>

        <!-- Tab body -->
        <AdminProfileTab
          v-if="activeTab === 'profil'"
          :profile="store.draft.value.profileData"
          :preview-resolver="store.resolvePreviewImageUrl"
          @image-uploaded="store.registerPendingImage"
        />

        <AdminProjectsTab
          v-else-if="activeTab === 'proyek'"
          :projects="store.draft.value.projectsData"
          :categories="store.draft.value.projectCategories"
          :preview-resolver="store.resolvePreviewImageUrl"
          @image-uploaded="store.registerPendingImage"
        />

        <AdminTrackRecordTab
          v-else-if="activeTab === 'rekam-jejak'"
          :experiences="store.draft.value.experiencesData"
          :education="store.draft.value.educationData"
          :certification-categories="store.draft.value.certificationCategories"
          :certifications="store.draft.value.certificationsData"
          :test-scores="store.draft.value.testScoresData"
          :languages="store.draft.value.languagesData"
        />

        <AdminSkillsTab
          v-else-if="activeTab === 'keahlian'"
          :skills="store.draft.value.skillsData"
          :marquee-stack="store.draft.value.marqueeStack"
        />
      </main>
    </template>
  </div>
</template>

<style scoped>
.auth-center {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
}

.auth-card {
  width: min(100%, 460px);
}

.auth-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.auth-icon-box {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: var(--accent-subtle);
  color: var(--accent-subtle-text);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.auth-title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
}

.auth-sub {
  font-size: 13px;
  color: var(--text-muted);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pw-wrap {
  position: relative;
}

.pw-input {
  padding-right: 40px;
}

.pw-toggle {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  color: var(--text-muted);
  display: grid;
  place-items: center;
  padding: 4px;
}

.auth-submit {
  width: 100%;
  padding: 10px 14px;
}

.auth-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-start;
  padding-top: 4px;
  border-top: 1px solid var(--border-hairline);
}

.muted-line {
  font-size: 13px;
  color: var(--text-muted);
  text-align: center;
}

.admin-topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--bg-glass);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-hairline);
}

.admin-topbar-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.topbar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar-title {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 600;
  line-height: 1.2;
}

.topbar-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  margin-top: 2px;
}

.dirty-pill,
.clean-pill {
  padding: 1px 6px;
  border-radius: var(--radius-xs);
}

.dirty-pill {
  background: rgba(245, 158, 11, 0.16);
  color: var(--accent-amber);
}

.clean-pill {
  background: var(--success-bg);
  color: var(--success);
}

.saved-time {
  color: var(--text-muted);
}

.topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.admin-main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 20px 64px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.notice-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  font-size: 13px;
  border: 1px solid transparent;
}

.notice-dismissible {
  align-items: center;
  justify-content: space-between;
}

.notice-content {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.notice-close {
  background: transparent;
  border: none;
  color: inherit;
  padding: 2px;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.notice-box code {
  font-family: var(--font-mono);
  font-size: 12px;
}

.notice-warn {
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.35);
  color: var(--text-primary);
}

.notice-err {
  background: var(--error-bg);
  border-color: rgba(229, 72, 77, 0.35);
  color: var(--error);
}

.notice-ok {
  background: var(--success-bg);
  border-color: rgba(76, 195, 138, 0.35);
  color: var(--success);
}

.validation-strip {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(229, 72, 77, 0.35);
  background: var(--error-bg);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.validation-strip-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.validation-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--error);
}

.validation-actions {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
}

.validation-list {
  font-size: 12px;
  color: var(--text-primary);
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 200px;
  overflow-y: auto;
}

.validation-ok-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 9px 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(76, 195, 138, 0.3);
  background: var(--success-bg);
  color: var(--success);
  font-size: 13px;
}

.admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  border-bottom: 1px solid var(--border-hairline);
  padding-bottom: 10px;
}

.admin-tab {
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.admin-tab.active {
  background: var(--bg-card);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

@media (max-width: 640px) {
  .hide-sm {
    display: none;
  }
  .admin-main {
    padding: 14px 14px 48px;
  }
}
</style>
