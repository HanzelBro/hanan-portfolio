<script setup>
import { ref, computed } from 'vue'
import { Plus, Trash2, ArrowUp, ArrowDown, Info } from 'lucide-vue-next'
import ImageUploader from './ImageUploader.vue'

const props = defineProps({
  projects: { type: Array, required: true },
  categories: { type: Array, required: true },
  previewResolver: { type: Function, required: true }
})

const emit = defineEmits(['image-uploaded'])

const selectedId = ref(props.projects[0]?.id ?? null)
const newTech = ref('')
const newFeature = ref('')
const newCatId = ref('')
const newCatLabel = ref('')

const selectableCategories = computed(() => props.categories.filter((c) => c.id !== 'all'))

const selectedProject = computed(() => props.projects.find((p) => p.id === selectedId.value) || props.projects[0] || null)

const getSpecialBadge = (id) => {
  if (id === 1) return 'Widget Antigravity Pet'
  if (id === 2) return 'Simulasi SpiruTwin Lab'
  if (id === 3) return 'Simulasi SafeRail Lab'
  return null
}

const nextId = () => Math.max(0, ...props.projects.map((p) => Number(p.id) || 0)) + 1

const addProject = () => {
  const firstCat = selectableCategories.value[0] || { id: 'opensource', label: 'Open Source & Tools' }
  const id = nextId()
  props.projects.push({
    id,
    title: 'Proyek Baru',
    category: firstCat.id,
    categoryLabel: firstCat.label,
    featured: false,
    status: '',
    image: '/images/project-antigravity-pet.jpg',
    imageAlt: 'Pratinjau proyek baru',
    summary: 'Ringkasan singkat proyek.',
    problemSolved: 'Masalah utama yang diselesaikan proyek ini.',
    techStack: ['JavaScript'],
    metrics: '',
    features: ['Fitur utama proyek.'],
    githubUrl: '',
    demoUrl: '',
    demoLabel: '',
    referenceUrl: '',
    referenceLabel: ''
  })
  selectedId.value = id
}

const removeProject = (proj) => {
  if (props.projects.length <= 1) return
  if (!window.confirm(`Hapus proyek "${proj.title}" (ID #${proj.id})?`)) return
  const idx = props.projects.findIndex((p) => p.id === proj.id)
  if (idx !== -1) {
    props.projects.splice(idx, 1)
    selectedId.value = props.projects[0]?.id ?? null
  }
}

const moveProject = (idx, dir) => {
  const target = idx + dir
  if (target < 0 || target >= props.projects.length) return
  const [item] = props.projects.splice(idx, 1)
  props.projects.splice(target, 0, item)
}

const onCategoryChange = (proj, catId) => {
  proj.category = catId
  const found = selectableCategories.value.find((c) => c.id === catId)
  if (found) proj.categoryLabel = found.label
}

const addTech = () => {
  if (!selectedProject.value) return
  const val = newTech.value.trim()
  if (!val) return
  selectedProject.value.techStack.push(val)
  newTech.value = ''
}

const addFeature = () => {
  if (!selectedProject.value) return
  const val = newFeature.value.trim()
  if (!val) return
  selectedProject.value.features.push(val)
  newFeature.value = ''
}

const addCategory = () => {
  const id = newCatId.value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const label = newCatLabel.value.trim()
  if (!id || !label) return
  if (props.categories.some((c) => c.id === id)) return
  props.categories.push({ id, label })
  newCatId.value = ''
  newCatLabel.value = ''
}

const removeCategory = (cat) => {
  if (cat.id === 'all') return
  const inUse = props.projects.some((p) => p.category === cat.id)
  if (inUse) {
    window.alert(`Kategori "${cat.label}" masih dipakai oleh proyek. Ubah kategori proyek tersebut terlebih dahulu.`)
    return
  }
  const idx = props.categories.findIndex((c) => c.id === cat.id)
  if (idx !== -1) props.categories.splice(idx, 1)
}
</script>

<template>
  <div class="admin-panel-stack">
    <section class="admin-card">
      <div class="admin-card-head">
        <h2 class="admin-card-title">Kategori Proyek</h2>
      </div>
      <div class="admin-list">
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="admin-list-row admin-list-row-wrap"
        >
          <input v-model="cat.id" type="text" class="admin-input mono" :disabled="cat.id === 'all'" />
          <input v-model="cat.label" type="text" class="admin-input" />
          <button
            type="button"
            class="admin-icon-btn danger"
            :disabled="cat.id === 'all'"
            aria-label="Hapus kategori"
            @click="removeCategory(cat)"
          >
            <Trash2 :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div class="admin-inline-add admin-inline-add-wrap">
        <input v-model="newCatId" type="text" class="admin-input mono" placeholder="id-kategori (mis. mobile)" />
        <input v-model="newCatLabel" type="text" class="admin-input" placeholder="Label kategori" />
        <button type="button" class="admin-btn admin-btn-secondary" @click="addCategory">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah</span>
        </button>
      </div>
    </section>

    <div class="admin-split">
      <aside class="admin-card admin-sidebar-list">
        <div class="admin-card-head">
          <h2 class="admin-card-title">Daftar Proyek ({{ projects.length }})</h2>
          <button type="button" class="admin-btn admin-btn-primary" @click="addProject">
            <Plus :size="14" aria-hidden="true" />
            <span>Baru</span>
          </button>
        </div>

        <div class="admin-item-picker">
          <div
            v-for="(proj, idx) in projects"
            :key="proj.id"
            :class="['admin-pick-item', { active: selectedProject?.id === proj.id }]"
            @click="selectedId = proj.id"
          >
            <div class="admin-pick-main">
              <span class="admin-pick-title">{{ proj.title }}</span>
              <span class="admin-pick-meta mono">
                #{{ proj.id }} · {{ proj.category }}<template v-if="proj.featured"> · Unggulan</template>
              </span>
            </div>
            <div class="admin-row-actions" @click.stop>
              <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveProject(idx, -1)">
                <ArrowUp :size="13" aria-hidden="true" />
              </button>
              <button type="button" class="admin-icon-btn" :disabled="idx === projects.length - 1" aria-label="Geser ke bawah" @click="moveProject(idx, 1)">
                <ArrowDown :size="13" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <section v-if="selectedProject" class="admin-card">
        <div class="admin-card-head">
          <div>
            <h2 class="admin-card-title">Edit Proyek #{{ selectedProject.id }}</h2>
            <p v-if="getSpecialBadge(selectedProject.id)" class="special-note">
              <Info :size="14" aria-hidden="true" />
              <span>Terhubung ke {{ getSpecialBadge(selectedProject.id) }} melalui ID #{{ selectedProject.id }}. ID ini dikunci otomatis.</span>
            </p>
          </div>
          <button
            type="button"
            class="admin-btn admin-btn-danger"
            :disabled="projects.length <= 1"
            @click="removeProject(selectedProject)"
          >
            <Trash2 :size="14" aria-hidden="true" />
            <span>Hapus</span>
          </button>
        </div>

        <div class="admin-grid-2">
          <label class="admin-field admin-span-2">
            <span>Judul Proyek</span>
            <input v-model="selectedProject.title" type="text" class="admin-input" />
          </label>

          <label class="admin-field">
            <span>Kategori</span>
            <select
              class="admin-select"
              :value="selectedProject.category"
              @change="onCategoryChange(selectedProject, $event.target.value)"
            >
              <option v-for="cat in selectableCategories" :key="cat.id" :value="cat.id">
                {{ cat.label }} ({{ cat.id }})
              </option>
            </select>
          </label>

          <label class="admin-field">
            <span>Label Status (opsional)</span>
            <input v-model="selectedProject.status" type="text" class="admin-input" placeholder="Mis. Sedang Berlangsung" />
          </label>

          <label class="admin-checkbox admin-span-2">
            <input v-model="selectedProject.featured" type="checkbox" />
            <span>Tampilkan di bagian Proyek Unggulan (Beranda)</span>
          </label>

          <label class="admin-field admin-span-2">
            <span>Metrik Singkat</span>
            <input v-model="selectedProject.metrics" type="text" class="admin-input" />
          </label>

          <label class="admin-field admin-span-2">
            <span>Ringkasan (Summary)</span>
            <textarea v-model="selectedProject.summary" rows="3" class="admin-textarea"></textarea>
          </label>

          <label class="admin-field admin-span-2">
            <span>Masalah yang Diselesaikan</span>
            <textarea v-model="selectedProject.problemSolved" rows="3" class="admin-textarea"></textarea>
          </label>
        </div>

        <div class="admin-divider"></div>

        <ImageUploader
          v-model="selectedProject.image"
          label="Gambar Cover Proyek"
          :prefix="'project-' + selectedProject.id"
          :max-dimension="1600"
          :preview-resolver="previewResolver"
          @uploaded="emit('image-uploaded', $event)"
        />

        <label class="admin-field admin-mt">
          <span>Teks Alt Gambar</span>
          <input v-model="selectedProject.imageAlt" type="text" class="admin-input" />
        </label>

        <div class="admin-divider"></div>

        <div class="admin-subsection">
          <h3 class="admin-subtitle">Tech Stack</h3>
          <div class="admin-tag-list">
            <span
              v-for="(tech, idx) in selectedProject.techStack"
              :key="'tech-' + idx"
              class="admin-tag-chip"
            >
              <span>{{ tech }}</span>
              <button type="button" class="admin-tag-remove" aria-label="Hapus tech" @click="selectedProject.techStack.splice(idx, 1)">
                &times;
              </button>
            </span>
          </div>
          <div class="admin-inline-add">
            <input v-model="newTech" type="text" class="admin-input" placeholder="Tambah teknologi..." @keydown.enter.prevent="addTech" />
            <button type="button" class="admin-btn admin-btn-secondary" @click="addTech">
              <Plus :size="14" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div class="admin-divider"></div>

        <div class="admin-subsection">
          <h3 class="admin-subtitle">Fitur / Poin Utama</h3>
          <div class="admin-list">
            <div v-for="(feat, idx) in selectedProject.features" :key="'feat-' + idx" class="admin-list-row">
              <textarea v-model="selectedProject.features[idx]" rows="2" class="admin-textarea"></textarea>
              <button type="button" class="admin-icon-btn danger" aria-label="Hapus fitur" @click="selectedProject.features.splice(idx, 1)">
                <Trash2 :size="14" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div class="admin-inline-add">
            <input v-model="newFeature" type="text" class="admin-input" placeholder="Tambah poin fitur..." @keydown.enter.prevent="addFeature" />
            <button type="button" class="admin-btn admin-btn-secondary" @click="addFeature">
              <Plus :size="14" aria-hidden="true" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div class="admin-divider"></div>

        <div class="admin-grid-2">
          <label class="admin-field admin-span-2">
            <span>URL GitHub (opsional)</span>
            <input v-model="selectedProject.githubUrl" type="url" class="admin-input mono" placeholder="https://github.com/..." />
          </label>
          <label class="admin-field">
            <span>URL Live Demo (opsional)</span>
            <input v-model="selectedProject.demoUrl" type="url" class="admin-input mono" placeholder="https://..." />
          </label>
          <label class="admin-field">
            <span>Label Tombol Demo</span>
            <input v-model="selectedProject.demoLabel" type="text" class="admin-input" placeholder="Buka Live Demo" />
          </label>
          <label class="admin-field">
            <span>URL Referensi / Sertifikat (opsional)</span>
            <input v-model="selectedProject.referenceUrl" type="url" class="admin-input mono" placeholder="https://..." />
          </label>
          <label class="admin-field">
            <span>Label Tombol Referensi</span>
            <input v-model="selectedProject.referenceLabel" type="text" class="admin-input" placeholder="Lihat Sertifikat" />
          </label>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.special-note {
  margin-top: 6px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--accent-subtle-text);
}

.admin-mt {
  margin-top: 12px;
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
