<script setup>
import { ref, computed } from 'vue'
import { Plus, Trash2, ArrowUp, ArrowDown, Search } from 'lucide-vue-next'

const props = defineProps({
  experiences: { type: Array, required: true },
  education: { type: Array, required: true },
  certificationCategories: { type: Array, required: true },
  certifications: { type: Array, required: true },
  testScores: { type: Array, required: true },
  languages: { type: Array, required: true }
})

const subTab = ref('pengalaman')
const certSearch = ref('')
const selectedExpId = ref(props.experiences[0]?.id ?? null)
const selectedCertId = ref(props.certifications[0]?.id ?? null)
const newExpTech = ref('')
const newExpAchievement = ref('')

const selectableCertCats = computed(() => props.certificationCategories.filter((c) => c.id !== 'featured'))

const selectedExp = computed(() => props.experiences.find((e) => e.id === selectedExpId.value) || props.experiences[0] || null)
const selectedCert = computed(() => props.certifications.find((c) => c.id === selectedCertId.value) || props.certifications[0] || null)

const filteredCerts = computed(() => {
  const q = certSearch.value.trim().toLowerCase()
  if (!q) return props.certifications
  return props.certifications.filter(
    (c) =>
      String(c.name || '').toLowerCase().includes(q) ||
      String(c.issuer || '').toLowerCase().includes(q) ||
      String(c.category || '').toLowerCase().includes(q)
  )
})

const nextNumericId = (arr) => Math.max(0, ...arr.map((x) => Number(x.id) || 0)) + 1

const moveItem = (arr, idx, dir) => {
  const target = idx + dir
  if (target < 0 || target >= arr.length) return
  const [item] = arr.splice(idx, 1)
  arr.splice(target, 0, item)
}

const addExperience = () => {
  const id = nextNumericId(props.experiences)
  props.experiences.unshift({
    id,
    role: 'Peran Baru',
    company: 'Nama Organisasi / Instansi',
    period: '2026',
    location: '',
    type: 'Organisasi',
    description: 'Deskripsi singkat peran.',
    achievements: ['Pencapaian atau kontribusi utama.'],
    techStack: ['Komunikasi'],
    referenceUrl: '',
    referenceLabel: ''
  })
  selectedExpId.value = id
}

const removeExperience = (exp) => {
  if (props.experiences.length <= 1) return
  if (!window.confirm(`Hapus pengalaman "${exp.role}"?`)) return
  const idx = props.experiences.findIndex((e) => e.id === exp.id)
  if (idx !== -1) {
    props.experiences.splice(idx, 1)
    selectedExpId.value = props.experiences[0]?.id ?? null
  }
}

const addExpAchievement = () => {
  if (!selectedExp.value) return
  const val = newExpAchievement.value.trim()
  if (!val) return
  selectedExp.value.achievements.push(val)
  newExpAchievement.value = ''
}

const addExpTech = () => {
  if (!selectedExp.value) return
  const val = newExpTech.value.trim()
  if (!val) return
  selectedExp.value.techStack.push(val)
  newExpTech.value = ''
}

const addEducation = () => {
  const id = nextNumericId(props.education)
  props.education.push({
    id,
    school: 'Nama Institusi',
    degree: 'Jurusan / Program Studi',
    period: '2026',
    status: 'Aktif',
    description: ''
  })
}

const removeEducation = (edu) => {
  if (props.education.length <= 1) return
  const idx = props.education.findIndex((e) => e.id === edu.id)
  if (idx !== -1) props.education.splice(idx, 1)
}

const addCert = () => {
  const id = nextNumericId(props.certifications)
  const firstCat = selectableCertCats.value[0]?.id || 'cloud-ai'
  props.certifications.unshift({
    id,
    name: 'Sertifikasi Baru',
    issuer: 'Penerbit',
    date: 'Des 2026',
    category: firstCat,
    credentialId: '',
    sourceLabel: '',
    url: 'https://',
    highlight: false
  })
  selectedCertId.value = id
}

const removeCert = (cert) => {
  if (props.certifications.length <= 1) return
  if (!window.confirm(`Hapus sertifikasi "${cert.name}"?`)) return
  const idx = props.certifications.findIndex((c) => c.id === cert.id)
  if (idx !== -1) {
    props.certifications.splice(idx, 1)
    selectedCertId.value = props.certifications[0]?.id ?? null
  }
}

const moveCertById = (certId, dir) => {
  const idx = props.certifications.findIndex((c) => c.id === certId)
  if (idx === -1) return
  moveItem(props.certifications, idx, dir)
}

const addScore = () => {
  const id = nextNumericId(props.testScores)
  props.testScores.push({
    id,
    name: 'Nama Tes',
    score: '0',
    date: '2026',
    issuer: '',
    note: ''
  })
}

const removeScore = (idx) => {
  props.testScores.splice(idx, 1)
}

const addLanguage = () => {
  props.languages.push({ name: 'Bahasa Baru', level: 'Dasar' })
}

const removeLanguage = (idx) => {
  if (props.languages.length <= 1) return
  props.languages.splice(idx, 1)
}
</script>

<template>
  <div class="admin-panel-stack">
    <div class="admin-subtabs" role="tablist" aria-label="Sub-bagian rekam jejak">
      <button
        type="button"
        role="tab"
        :aria-selected="subTab === 'pengalaman'"
        :class="['admin-subtab', { active: subTab === 'pengalaman' }]"
        @click="subTab = 'pengalaman'"
      >
        Pengalaman ({{ experiences.length }})
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="subTab === 'pendidikan'"
        :class="['admin-subtab', { active: subTab === 'pendidikan' }]"
        @click="subTab = 'pendidikan'"
      >
        Pendidikan ({{ education.length }})
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="subTab === 'sertifikasi'"
        :class="['admin-subtab', { active: subTab === 'sertifikasi' }]"
        @click="subTab = 'sertifikasi'"
      >
        Sertifikasi ({{ certifications.length }})
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="subTab === 'skor'"
        :class="['admin-subtab', { active: subTab === 'skor' }]"
        @click="subTab = 'skor'"
      >
        Skor & Bahasa
      </button>
    </div>

    <!-- Pengalaman -->
    <div v-if="subTab === 'pengalaman'" class="admin-split">
      <aside class="admin-card admin-sidebar-list">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Pengalaman</h2>
          <button type="button" class="admin-btn admin-btn-primary" @click="addExperience">
            <Plus :size="14" aria-hidden="true" />
            <span>Baru</span>
          </button>
        </div>
        <div class="admin-item-picker">
          <div
            v-for="(exp, idx) in experiences"
            :key="exp.id"
            :class="['admin-pick-item', { active: selectedExp?.id === exp.id }]"
            @click="selectedExpId = exp.id"
          >
            <div class="admin-pick-main">
              <span class="admin-pick-title">{{ exp.role }}</span>
              <span class="admin-pick-meta mono">{{ exp.period }} · {{ exp.type }}</span>
            </div>
            <div class="admin-row-actions" @click.stop>
              <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveItem(experiences, idx, -1)">
                <ArrowUp :size="13" aria-hidden="true" />
              </button>
              <button type="button" class="admin-icon-btn" :disabled="idx === experiences.length - 1" aria-label="Geser ke bawah" @click="moveItem(experiences, idx, 1)">
                <ArrowDown :size="13" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <section v-if="selectedExp" class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Edit Pengalaman #{{ selectedExp.id }}</h2>
          <button type="button" class="admin-btn admin-btn-danger" :disabled="experiences.length <= 1" @click="removeExperience(selectedExp)">
            <Trash2 :size="14" aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>
        <div class="admin-grid-2">
          <label class="admin-field admin-span-2">
            <span>Peran / Posisi</span>
            <input v-model="selectedExp.role" type="text" class="admin-input" />
          </label>
          <label class="admin-field admin-span-2">
            <span>Organisasi / Penyelenggara</span>
            <input v-model="selectedExp.company" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Periode</span>
            <input v-model="selectedExp.period" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Lokasi</span>
            <input v-model="selectedExp.location" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Tipe</span>
            <input v-model="selectedExp.type" type="text" class="admin-input" placeholder="Organisasi / Prestasi / Volunteering" />
          </label>
          <label class="admin-field admin-span-2">
            <span>Deskripsi</span>
            <textarea v-model="selectedExp.description" rows="3" class="admin-textarea"></textarea>
          </label>
        </div>

        <div class="admin-divider"></div>

        <div class="admin-subsection">
          <h3 class="admin-subtitle">Pencapaian / Poin Kontribusi</h3>
          <div class="admin-list">
            <div v-for="(ach, idx) in selectedExp.achievements" :key="'ach-' + idx" class="admin-list-row">
              <textarea v-model="selectedExp.achievements[idx]" rows="2" class="admin-textarea"></textarea>
              <button type="button" class="admin-icon-btn danger" aria-label="Hapus pencapaian" @click="selectedExp.achievements.splice(idx, 1)">
                <Trash2 :size="14" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div class="admin-inline-add">
            <input v-model="newExpAchievement" type="text" class="admin-input" placeholder="Tambah pencapaian..." @keydown.enter.prevent="addExpAchievement" />
            <button type="button" class="admin-btn admin-btn-secondary" @click="addExpAchievement">
              <Plus :size="14" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div class="admin-divider"></div>

        <div class="admin-subsection">
          <h3 class="admin-subtitle">Skill / Tag Terkait</h3>
          <div class="admin-tag-list">
            <span v-for="(tech, idx) in selectedExp.techStack" :key="'et-' + idx" class="admin-tag-chip">
              <span>{{ tech }}</span>
              <button type="button" class="admin-tag-remove" aria-label="Hapus tag" @click="selectedExp.techStack.splice(idx, 1)">&times;</button>
            </span>
          </div>
          <div class="admin-inline-add">
            <input v-model="newExpTech" type="text" class="admin-input" placeholder="Tambah tag..." @keydown.enter.prevent="addExpTech" />
            <button type="button" class="admin-btn admin-btn-secondary" @click="addExpTech">
              <Plus :size="14" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div class="admin-divider"></div>

        <div class="admin-grid-2">
          <label class="admin-field">
            <span>URL Referensi (opsional)</span>
            <input v-model="selectedExp.referenceUrl" type="url" class="admin-input mono" placeholder="https://..." />
          </label>
          <label class="admin-field">
            <span>Label Referensi</span>
            <input v-model="selectedExp.referenceLabel" type="text" class="admin-input" />
          </label>
        </div>
      </section>
    </div>

    <!-- Pendidikan -->
    <div v-else-if="subTab === 'pendidikan'" class="admin-panel-stack">
      <div class="admin-card-head">
        <h2 class="admin-card-title">Riwayat Pendidikan</h2>
        <button type="button" class="admin-btn admin-btn-primary" @click="addEducation">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah Pendidikan</span>
        </button>
      </div>
      <section v-for="(edu, idx) in education" :key="edu.id" class="admin-card">
        <div class="admin-card-head">
          <h3 class="admin-subtitle">Pendidikan #{{ edu.id }}</h3>
          <div class="admin-row-actions">
            <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveItem(education, idx, -1)">
              <ArrowUp :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn" :disabled="idx === education.length - 1" aria-label="Geser ke bawah" @click="moveItem(education, idx, 1)">
              <ArrowDown :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn danger" :disabled="education.length <= 1" aria-label="Hapus pendidikan" @click="removeEducation(edu)">
              <Trash2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div class="admin-grid-2">
          <label class="admin-field">
            <span>Nama Sekolah / Kampus</span>
            <input v-model="edu.school" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Jurusan / Program Studi</span>
            <input v-model="edu.degree" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Periode</span>
            <input v-model="edu.period" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Status</span>
            <input v-model="edu.status" type="text" class="admin-input" />
          </label>
          <label class="admin-field admin-span-2">
            <span>Deskripsi</span>
            <textarea v-model="edu.description" rows="2" class="admin-textarea"></textarea>
          </label>
        </div>
      </section>
    </div>

    <!-- Sertifikasi -->
    <div v-else-if="subTab === 'sertifikasi'" class="admin-split">
      <aside class="admin-card admin-sidebar-list">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Sertifikasi ({{ filteredCerts.length }})</h2>
          <button type="button" class="admin-btn admin-btn-primary" @click="addCert">
            <Plus :size="14" aria-hidden="true" />
            <span>Baru</span>
          </button>
        </div>
        <div class="search-box">
          <Search :size="14" class="search-icon" aria-hidden="true" />
          <input v-model="certSearch" type="search" class="admin-input search-input" placeholder="Cari sertifikasi..." />
        </div>
        <div class="admin-item-picker cert-scroll">
          <div
            v-for="cert in filteredCerts"
            :key="cert.id"
            :class="['admin-pick-item', { active: selectedCert?.id === cert.id }]"
            @click="selectedCertId = cert.id"
          >
            <div class="admin-pick-main">
              <span class="admin-pick-title">{{ cert.name }}</span>
              <span class="admin-pick-meta mono">
                #{{ cert.id }} · {{ cert.category }}<template v-if="cert.highlight"> · Unggulan</template>
              </span>
            </div>
            <div class="admin-row-actions" @click.stop>
              <button type="button" class="admin-icon-btn" aria-label="Geser ke atas" @click="moveCertById(cert.id, -1)">
                <ArrowUp :size="13" aria-hidden="true" />
              </button>
              <button type="button" class="admin-icon-btn" aria-label="Geser ke bawah" @click="moveCertById(cert.id, 1)">
                <ArrowDown :size="13" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <section v-if="selectedCert" class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Edit Sertifikasi #{{ selectedCert.id }}</h2>
          <button type="button" class="admin-btn admin-btn-danger" :disabled="certifications.length <= 1" @click="removeCert(selectedCert)">
            <Trash2 :size="14" aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>
        <div class="admin-grid-2">
          <label class="admin-field admin-span-2">
            <span>Nama Sertifikat / Badge</span>
            <input v-model="selectedCert.name" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Penerbit</span>
            <input v-model="selectedCert.issuer" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Tanggal / Periode</span>
            <input v-model="selectedCert.date" type="text" class="admin-input" />
          </label>
          <label class="admin-field">
            <span>Kategori</span>
            <select v-model="selectedCert.category" class="admin-select">
              <option v-for="cat in selectableCertCats" :key="cat.id" :value="cat.id">
                {{ cat.label }} ({{ cat.id }})
              </option>
            </select>
          </label>
          <label class="admin-field">
            <span>ID Kredensial (opsional)</span>
            <input v-model="selectedCert.credentialId" type="text" class="admin-input mono" />
          </label>
          <label class="admin-field admin-span-2">
            <span>Label Sumber (opsional)</span>
            <input v-model="selectedCert.sourceLabel" type="text" class="admin-input" placeholder="Mis. Terverifikasi via Credly" />
          </label>
          <label class="admin-field admin-span-2">
            <span>URL Verifikasi (wajib https://)</span>
            <input v-model="selectedCert.url" type="url" class="admin-input mono" placeholder="https://..." />
          </label>
          <label class="admin-checkbox admin-span-2">
            <input v-model="selectedCert.highlight" type="checkbox" />
            <span>Tandai sebagai Sertifikasi Unggulan</span>
          </label>
        </div>
      </section>
    </div>

    <!-- Skor & Bahasa -->
    <div v-else class="admin-panel-stack">
      <section class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Skor Tes</h2>
          <button type="button" class="admin-btn admin-btn-secondary" @click="addScore">
            <Plus :size="14" aria-hidden="true" />
            <span>Tambah Skor</span>
          </button>
        </div>
        <div class="admin-list">
          <div v-for="(item, idx) in testScores" :key="item.id" class="score-box">
            <div class="admin-grid-2">
              <label class="admin-field">
                <span>Nama Tes</span>
                <input v-model="item.name" type="text" class="admin-input" />
              </label>
              <label class="admin-field">
                <span>Skor</span>
                <input v-model="item.score" type="text" class="admin-input mono" />
              </label>
              <label class="admin-field">
                <span>Tanggal</span>
                <input v-model="item.date" type="text" class="admin-input" />
              </label>
              <label class="admin-field">
                <span>Penyelenggara</span>
                <input v-model="item.issuer" type="text" class="admin-input" />
              </label>
              <label class="admin-field admin-span-2">
                <span>Catatan</span>
                <input v-model="item.note" type="text" class="admin-input" />
              </label>
            </div>
            <div class="score-actions">
              <button type="button" class="admin-btn admin-btn-danger" @click="removeScore(idx)">
                <Trash2 :size="14" aria-hidden="true" />
                <span>Hapus Skor</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Bahasa</h2>
          <button type="button" class="admin-btn admin-btn-secondary" @click="addLanguage">
            <Plus :size="14" aria-hidden="true" />
            <span>Tambah Bahasa</span>
          </button>
        </div>
        <div class="admin-list">
          <div v-for="(lang, idx) in languages" :key="'lang-' + idx" class="admin-list-row admin-list-row-wrap">
            <input v-model="lang.name" type="text" class="admin-input" placeholder="Nama bahasa" />
            <input v-model="lang.level" type="text" class="admin-input" placeholder="Tingkat kemahiran" />
            <button type="button" class="admin-icon-btn danger" :disabled="languages.length <= 1" aria-label="Hapus bahasa" @click="removeLanguage(idx)">
              <Trash2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin-subtabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.admin-subtab {
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.admin-subtab.active {
  background: var(--accent-subtle);
  border-color: var(--accent);
  color: var(--accent-subtle-text);
}

.search-box {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  padding-left: 32px;
}

.cert-scroll {
  max-height: 460px;
  overflow-y: auto;
}

.score-box {
  padding: 12px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.score-actions {
  display: flex;
  justify-content: flex-end;
}

.admin-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.admin-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-raised);
  font-size: 12px;
  color: var(--text-primary);
}

.admin-tag-remove {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 15px;
  line-height: 1;
  padding: 0 2px;
}

.admin-tag-remove:hover {
  color: var(--error);
}
</style>
