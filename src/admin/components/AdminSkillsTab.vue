<script setup>
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-vue-next'
import { ALLOWED_MARQUEE_TONES } from '../../data/portfolioValidator.js'

const props = defineProps({
  skills: { type: Array, required: true },
  marqueeStack: { type: Array, required: true }
})

const moveItem = (arr, idx, dir) => {
  const target = idx + dir
  if (target < 0 || target >= arr.length) return
  const [item] = arr.splice(idx, 1)
  arr.splice(target, 0, item)
}

const addSkillGroup = () => {
  props.skills.push({
    category: 'Kategori Keahlian Baru',
    description: 'Deskripsi singkat kelompok keahlian.',
    items: [
      {
        name: 'Nama Keahlian',
        level: 'Aktif',
        highlight: false,
        detail: 'Detail singkat penggunaan atau pencapaian.'
      }
    ]
  })
}

const removeSkillGroup = (idx) => {
  if (props.skills.length <= 1) return
  if (!window.confirm(`Hapus kategori keahlian "${props.skills[idx].category}"?`)) return
  props.skills.splice(idx, 1)
}

const addSkillItem = (group) => {
  group.items.push({
    name: 'Keahlian Baru',
    level: 'Aktif',
    highlight: false,
    detail: 'Detail penggunaan.'
  })
}

const removeSkillItem = (group, idx) => {
  if (group.items.length <= 1) return
  group.items.splice(idx, 1)
}

const addMarqueeItem = () => {
  props.marqueeStack.push({
    name: 'Teknologi Baru',
    tag: 'Stack',
    tone: 'teal'
  })
}

const removeMarqueeItem = (idx) => {
  if (props.marqueeStack.length <= 1) return
  props.marqueeStack.splice(idx, 1)
}
</script>

<template>
  <div class="admin-panel-stack">
    <section class="admin-card">
      <div class="admin-card-head">
        <h2 class="admin-card-title">Tech Marquee (Beranda)</h2>
        <button type="button" class="admin-btn admin-btn-secondary" @click="addMarqueeItem">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah Stack</span>
        </button>
      </div>
      <div class="admin-list">
        <div
          v-for="(item, idx) in marqueeStack"
          :key="'mq-' + idx"
          class="marquee-row"
        >
          <input v-model="item.name" type="text" class="admin-input" placeholder="Nama" />
          <input v-model="item.tag" type="text" class="admin-input mono" placeholder="Tag singkat" />
          <select v-model="item.tone" class="admin-select mono">
            <option v-for="tone in ALLOWED_MARQUEE_TONES" :key="tone" :value="tone">{{ tone }}</option>
          </select>
          <div class="admin-row-actions">
            <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveItem(marqueeStack, idx, -1)">
              <ArrowUp :size="13" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn" :disabled="idx === marqueeStack.length - 1" aria-label="Geser ke bawah" @click="moveItem(marqueeStack, idx, 1)">
              <ArrowDown :size="13" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn danger" :disabled="marqueeStack.length <= 1" aria-label="Hapus stack" @click="removeMarqueeItem(idx)">
              <Trash2 :size="13" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <div class="admin-card-head">
      <h2 class="admin-card-title">Kelompok Keahlian ({{ skills.length }})</h2>
      <button type="button" class="admin-btn admin-btn-primary" @click="addSkillGroup">
        <Plus :size="14" aria-hidden="true" />
        <span>Tambah Kategori</span>
      </button>
    </div>

    <section v-for="(group, gIdx) in skills" :key="'sg-' + gIdx" class="admin-card">
      <div class="admin-card-head">
        <h3 class="admin-subtitle">Kategori #{{ gIdx + 1 }}</h3>
        <div class="admin-row-actions">
          <button type="button" class="admin-icon-btn" :disabled="gIdx === 0" aria-label="Geser ke atas" @click="moveItem(skills, gIdx, -1)">
            <ArrowUp :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="admin-icon-btn" :disabled="gIdx === skills.length - 1" aria-label="Geser ke bawah" @click="moveItem(skills, gIdx, 1)">
            <ArrowDown :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="admin-icon-btn danger" :disabled="skills.length <= 1" aria-label="Hapus kategori" @click="removeSkillGroup(gIdx)">
            <Trash2 :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="admin-grid-2">
        <label class="admin-field">
          <span>Nama Kategori</span>
          <input v-model="group.category" type="text" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Deskripsi Kategori</span>
          <input v-model="group.description" type="text" class="admin-input" />
        </label>
      </div>

      <div class="admin-divider"></div>

      <div class="admin-list">
        <div v-for="(item, iIdx) in group.items" :key="'si-' + iIdx" class="skill-item-box">
          <div class="admin-grid-2">
            <label class="admin-field">
              <span>Nama Keahlian</span>
              <input v-model="item.name" type="text" class="admin-input" />
            </label>
            <label class="admin-field">
              <span>Level / Label</span>
              <input v-model="item.level" type="text" class="admin-input" />
            </label>
            <label class="admin-field admin-span-2">
              <span>Detail</span>
              <textarea v-model="item.detail" rows="2" class="admin-textarea"></textarea>
            </label>
          </div>
          <div class="skill-item-footer">
            <label class="admin-checkbox">
              <input v-model="item.highlight" type="checkbox" />
              <span>Sorot sebagai keahlian utama</span>
            </label>
            <div class="admin-row-actions">
              <button type="button" class="admin-icon-btn" :disabled="iIdx === 0" aria-label="Geser ke atas" @click="moveItem(group.items, iIdx, -1)">
                <ArrowUp :size="13" aria-hidden="true" />
              </button>
              <button type="button" class="admin-icon-btn" :disabled="iIdx === group.items.length - 1" aria-label="Geser ke bawah" @click="moveItem(group.items, iIdx, 1)">
                <ArrowDown :size="13" aria-hidden="true" />
              </button>
              <button type="button" class="admin-icon-btn danger" :disabled="group.items.length <= 1" aria-label="Hapus item" @click="removeSkillItem(group, iIdx)">
                <Trash2 :size="13" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="admin-mt-sm">
        <button type="button" class="admin-btn admin-btn-secondary" @click="addSkillItem(group)">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah Keahlian di Kategori Ini</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.marquee-row {
  display: grid;
  grid-template-columns: 1.4fr 1fr 0.9fr auto;
  gap: 8px;
  align-items: center;
}

.skill-item-box {
  padding: 12px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skill-item-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.admin-mt-sm {
  margin-top: 12px;
}

@media (max-width: 720px) {
  .marquee-row {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
