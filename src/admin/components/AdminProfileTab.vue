<script setup>
import { ref } from 'vue'
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-vue-next'
import ImageUploader from './ImageUploader.vue'

const props = defineProps({
  profile: { type: Object, required: true },
  previewResolver: { type: Function, required: true }
})

const emit = defineEmits(['image-uploaded'])

const newRole = ref('')

const addRole = () => {
  const val = newRole.value.trim()
  if (!val) return
  props.profile.roles.push(val)
  newRole.value = ''
}

const removeRole = (idx) => {
  if (props.profile.roles.length <= 1) return
  props.profile.roles.splice(idx, 1)
}

const moveRole = (idx, dir) => {
  const target = idx + dir
  if (target < 0 || target >= props.profile.roles.length) return
  const [item] = props.profile.roles.splice(idx, 1)
  props.profile.roles.splice(target, 0, item)
}

const addHighlight = () => {
  props.profile.summaryHighlights.push({ label: '', value: '' })
}

const removeHighlight = (idx) => {
  props.profile.summaryHighlights.splice(idx, 1)
}

const moveHighlight = (idx, dir) => {
  const target = idx + dir
  if (target < 0 || target >= props.profile.summaryHighlights.length) return
  const [item] = props.profile.summaryHighlights.splice(idx, 1)
  props.profile.summaryHighlights.splice(target, 0, item)
}
</script>

<template>
  <div class="admin-panel-stack">
    <section class="admin-card">
      <h2 class="admin-card-title">Identitas & Foto Profil</h2>
      <div class="admin-grid-2">
        <label class="admin-field">
          <span>Nama Lengkap</span>
          <input v-model="profile.name" type="text" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Inisial</span>
          <input v-model="profile.initials" type="text" class="admin-input mono" maxlength="4" />
        </label>
        <label class="admin-field admin-span-2">
          <span>Judul / Peran Utama</span>
          <input v-model="profile.title" type="text" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Status Ketersediaan</span>
          <input v-model="profile.status" type="text" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Email Publik</span>
          <input v-model="profile.email" type="email" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Nomor Telepon / WhatsApp (CV)</span>
          <input
            v-model="profile.phone"
            type="tel"
            class="admin-input mono"
            placeholder="+62 812 3456 7890"
          />
        </label>
        <label class="admin-field">
          <span>Lokasi</span>
          <input v-model="profile.location" type="text" class="admin-input" />
        </label>
        <label class="admin-field">
          <span>Institusi / Kampus</span>
          <input v-model="profile.institution" type="text" class="admin-input" />
        </label>
        <label class="admin-field admin-span-2">
          <span>Bio Singkat</span>
          <textarea v-model="profile.bio" rows="4" class="admin-textarea"></textarea>
        </label>
      </div>

      <div class="admin-divider"></div>

      <ImageUploader
        v-model="profile.avatar"
        label="Foto Profil (Avatar)"
        prefix="avatar"
        :max-dimension="1024"
        :preview-resolver="previewResolver"
        @uploaded="emit('image-uploaded', $event)"
      />
    </section>

    <section class="admin-card">
      <h2 class="admin-card-title">Tautan Sosial & Kredensial</h2>
      <div class="admin-grid-2">
        <label class="admin-field">
          <span>URL LinkedIn</span>
          <input v-model="profile.linkedin" type="url" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>Teks Tampilan LinkedIn</span>
          <input v-model="profile.linkedinDisplay" type="text" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>URL GitHub</span>
          <input v-model="profile.github" type="url" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>Teks Tampilan GitHub</span>
          <input v-model="profile.githubDisplay" type="text" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>URL Credly</span>
          <input v-model="profile.credly" type="url" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>Teks Tampilan Credly</span>
          <input v-model="profile.credlyDisplay" type="text" class="admin-input mono" />
        </label>
        <label class="admin-field">
          <span>URL Spotify (Coding Playlist / Track)</span>
          <input
            v-model="profile.spotifyUrl"
            type="url"
            class="admin-input mono"
            placeholder="https://open.spotify.com/playlist/..."
          />
        </label>
        <label class="admin-field">
          <span>Label Coding Playlist</span>
          <input
            v-model="profile.spotifyLabel"
            type="text"
            class="admin-input"
            placeholder="Coding Playlist"
          />
        </label>
      </div>
    </section>

    <section class="admin-card">
      <h2 class="admin-card-title">Daftar Peran Bergantian (Hero Typewriter)</h2>
      <div class="admin-list">
        <div
          v-for="(role, idx) in profile.roles"
          :key="'role-' + idx"
          class="admin-list-row"
        >
          <input
            v-model="profile.roles[idx]"
            type="text"
            class="admin-input"
            :aria-label="'Peran ' + (idx + 1)"
          />
          <div class="admin-row-actions">
            <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveRole(idx, -1)">
              <ArrowUp :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn" :disabled="idx === profile.roles.length - 1" aria-label="Geser ke bawah" @click="moveRole(idx, 1)">
              <ArrowDown :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn danger" :disabled="profile.roles.length <= 1" aria-label="Hapus peran" @click="removeRole(idx)">
              <Trash2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div class="admin-inline-add">
        <input
          v-model="newRole"
          type="text"
          class="admin-input"
          placeholder="Tambah peran baru..."
          @keydown.enter.prevent="addRole"
        />
        <button type="button" class="admin-btn admin-btn-secondary" @click="addRole">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah</span>
        </button>
      </div>
    </section>

    <section class="admin-card">
      <div class="admin-card-head">
        <h2 class="admin-card-title">Ringkasan Sorotan (Summary Highlights)</h2>
        <button type="button" class="admin-btn admin-btn-secondary" @click="addHighlight">
          <Plus :size="14" aria-hidden="true" />
          <span>Tambah Sorotan</span>
        </button>
      </div>

      <div class="admin-list">
        <div
          v-for="(item, idx) in profile.summaryHighlights"
          :key="'hl-' + idx"
          class="admin-list-row admin-list-row-wrap"
        >
          <input v-model="item.label" type="text" class="admin-input" placeholder="Label (mis. Fokus Teknis)" />
          <input v-model="item.value" type="text" class="admin-input" placeholder="Nilai ringkas" />
          <div class="admin-row-actions">
            <button type="button" class="admin-icon-btn" :disabled="idx === 0" aria-label="Geser ke atas" @click="moveHighlight(idx, -1)">
              <ArrowUp :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn" :disabled="idx === profile.summaryHighlights.length - 1" aria-label="Geser ke bawah" @click="moveHighlight(idx, 1)">
              <ArrowDown :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="admin-icon-btn danger" aria-label="Hapus sorotan" @click="removeHighlight(idx)">
              <Trash2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
