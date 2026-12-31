<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useEventListener, useClipboard } from '@vueuse/core'
import {
  Search,
  X,
  Sun,
  Moon,
  Mail,
  Terminal,
  ArrowUpRight,
  Compass,
  FolderGit2,
  Award,
  Bot,
  Volume2,
  VolumeX,
  Headphones,
  SkipForward,
  FileText,
  FlaskConical
} from 'lucide-vue-next'
import {
  profileData,
  projectsData,
  certificationsData
} from '../data/portfolioData.js'
import { usePet } from '../composables/usePet.js'
import { useSound } from '../composables/useSound.js'
import { useAmbientAudio } from '../composables/useAmbientAudio.js'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  currentTheme: {
    type: String,
    default: 'dark'
  }
})

const emit = defineEmits(['close', 'open', 'toggle-theme', 'open-project', 'navigate', 'open-contact', 'open-lab', 'open-cv'])

const dialogRef = ref(null)
const inputRef = ref(null)
const query = ref('')
const activeIndex = ref(0)

const { copy } = useClipboard({ source: () => profileData.email })
const { cycleCharacter, cycleAccessory, toggleStyleMode, styleMode } = usePet()
const { soundEnabled, toggleSound } = useSound()
const { ambientPlaying, currentTrack, toggleAmbient, nextTrack } = useAmbientAudio()

const allItems = computed(() => {
  const actions = [
    {
      id: 'act-theme',
      group: 'Aksi Cepat',
      label: props.currentTheme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap',
      hint: 'Tema',
      icon: props.currentTheme === 'dark' ? Sun : Moon,
      run: () => emit('toggle-theme')
    },
    {
      id: 'act-contact',
      group: 'Aksi Cepat',
      label: 'Hubungi & Kirim Pesan',
      hint: 'Dialog',
      icon: Mail,
      run: () => emit('open-contact')
    },
    {
      id: 'act-email',
      group: 'Aksi Cepat',
      label: `Salin Email (${profileData.email})`,
      hint: 'Clipboard',
      icon: Mail,
      run: () => copy()
    },
    {
      id: 'act-cv',
      group: 'Aksi Cepat',
      label: 'Lihat & Unduh CV (PDF)',
      hint: 'CV',
      icon: FileText,
      run: () => emit('open-cv')
    },
    {
      id: 'act-sound',
      group: 'Aksi Cepat',
      label: soundEnabled.value ? 'Bisukan Efek Suara UI' : 'Aktifkan Efek Suara UI',
      hint: 'Audio',
      icon: soundEnabled.value ? VolumeX : Volume2,
      run: () => toggleSound()
    },
    {
      id: 'act-ambient',
      group: 'Aksi Cepat',
      label: ambientPlaying.value
        ? 'Jeda Lo-Fi (' + currentTrack.value.title + ')'
        : 'Putar Musik Lo-Fi (' + currentTrack.value.title + ')',
      hint: 'Lo-Fi',
      icon: Headphones,
      run: () => toggleAmbient()
    },
    {
      id: 'act-ambient-next',
      group: 'Aksi Cepat',
      label: 'Ganti Lagu Lo-Fi Berikutnya',
      hint: 'Lo-Fi',
      icon: SkipForward,
      run: () => nextTrack()
    },
    {
      id: 'act-saferail',
      group: 'Aksi Cepat',
      label: 'Buka SafeRail IoT Simulator',
      hint: 'Simulasi',
      icon: FlaskConical,
      run: () => emit('open-lab', 'saferail')
    },
    {
      id: 'act-spirutwin',
      group: 'Aksi Cepat',
      label: 'Buka Simulasi SpiruTwin',
      hint: 'Simulasi',
      icon: FlaskConical,
      run: () => emit('open-lab', 'spirutwin')
    },
    {
      id: 'act-pet-char',
      group: 'Aksi Cepat',
      label: 'Ganti Karakter Antigravity Pet',
      hint: 'Live Pet',
      icon: Bot,
      run: () => cycleCharacter()
    },
    {
      id: 'act-pet-acc',
      group: 'Aksi Cepat',
      label: 'Ganti Aksesori Antigravity Pet',
      hint: 'Aksesori',
      icon: Bot,
      run: () => cycleAccessory()
    },
    {
      id: 'act-pet-mode',
      group: 'Aksi Cepat',
      label: styleMode.value === 'pixel' ? 'Ubah Pet ke Mode Vector' : 'Ubah Pet ke Mode 8-bit',
      hint: 'Render',
      icon: Bot,
      run: () => toggleStyleMode()
    },
    {
      id: 'act-terminal',
      group: 'Aksi Cepat',
      label: 'Lompat ke Terminal Interaktif',
      hint: 'Beranda',
      icon: Terminal,
      run: () => emit('navigate', 'beranda', { scrollToId: 'terminal' })
    },
    {
      id: 'act-linkedin',
      group: 'Aksi Cepat',
      label: 'Buka Profil LinkedIn',
      hint: 'Eksternal',
      icon: ArrowUpRight,
      run: () => window.open(profileData.linkedin, '_blank', 'noopener,noreferrer')
    },
    {
      id: 'act-github',
      group: 'Aksi Cepat',
      label: 'Buka Profil GitHub',
      hint: 'Eksternal',
      icon: ArrowUpRight,
      run: () => window.open(profileData.github, '_blank', 'noopener,noreferrer')
    },
    {
      id: 'act-credly',
      group: 'Aksi Cepat',
      label: 'Buka Profil Credly',
      hint: 'Eksternal',
      icon: ArrowUpRight,
      run: () => window.open(profileData.credly, '_blank', 'noopener,noreferrer')
    }
  ]

  const sections = [
    { id: 'sec-beranda', label: 'Beranda', target: 'beranda', tab: null, hint: '#/' },
    { id: 'sec-proyek', label: 'Proyek & Karya Pilihan', target: 'proyek', tab: null, hint: '#/proyek' },
    { id: 'sec-pengalaman', label: 'Rekam Jejak: Pengalaman & Pendidikan', target: 'rekam-jejak', tab: 'pengalaman', hint: '#/rekam-jejak' },
    { id: 'sec-sertifikasi', label: `Rekam Jejak: Sertifikasi (${certificationsData.length})`, target: 'rekam-jejak', tab: 'sertifikasi', hint: '?tab=sertifikasi' },
    { id: 'sec-keahlian', label: 'Rekam Jejak: Keahlian Teknis', target: 'rekam-jejak', tab: 'keahlian', hint: '?tab=keahlian' }
  ].map((s) => ({
    id: s.id,
    group: 'Navigasi Laman',
    label: s.label,
    hint: s.hint,
    icon: Compass,
    run: () => emit('navigate', s.target, s.tab ? { tab: s.tab } : undefined)
  }))

  const projects = projectsData.map((p) => ({
    id: 'proj-' + p.id,
    group: 'Proyek',
    label: p.title,
    hint: p.categoryLabel,
    icon: FolderGit2,
    run: () => emit('open-project', p.id)
  }))

  const certs = certificationsData
    .filter((c) => c.highlight)
    .map((c) => ({
      id: 'cert-' + c.id,
      group: 'Sertifikasi Unggulan',
      label: c.name,
      hint: c.issuer,
      icon: Award,
      run: () => window.open(c.url, '_blank', 'noopener,noreferrer')
    }))

  return [...actions, ...sections, ...projects, ...certs]
})

const filteredItems = computed(() => {
  const q = query.value.toLowerCase().trim()
  if (!q) return allItems.value
  return allItems.value.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q)
  )
})

const groupedItems = computed(() => {
  const groups = []
  let idx = 0
  for (const item of filteredItems.value) {
    let g = groups.find((x) => x.name === item.group)
    if (!g) {
      g = { name: item.group, items: [] }
      groups.push(g)
    }
    g.items.push({ ...item, flatIndex: idx })
    idx += 1
  }
  return groups
})

watch(query, () => {
  activeIndex.value = 0
})

watch(
  () => props.isOpen,
  async (val) => {
    const el = dialogRef.value
    if (!el) return
    if (val && !el.open) {
      query.value = ''
      activeIndex.value = 0
      el.showModal()
      await nextTick()
      inputRef.value?.focus()
    } else if (!val && el.open) {
      el.close()
    }
  }
)

useEventListener(window, 'keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (props.isOpen) {
      emit('close')
    } else {
      emit('open')
    }
  }
})

const selectItem = (item) => {
  emit('close')
  item.run()
}

const onInputKeydown = (event) => {
  const total = filteredItems.value.length
  if (total === 0) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % total
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + total) % total
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const item = filteredItems.value[activeIndex.value]
    if (item) selectItem(item)
  }
}

const handleClose = () => {
  emit('close')
}

let pressedOutside = false
const isOutside = (event, el) => {
  const r = el.getBoundingClientRect()
  return event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom
}
const onPointerDown = (event) => {
  if (!dialogRef.value?.open) return
  pressedOutside = isOutside(event, dialogRef.value)
}
const onPointerUp = (event) => {
  if (!dialogRef.value?.open) return
  if (pressedOutside && isOutside(event, dialogRef.value)) {
    emit('close')
  }
  pressedOutside = false
}

onMounted(() => {
  if (!('closedBy' in HTMLDialogElement.prototype) && dialogRef.value) {
    dialogRef.value.addEventListener('pointerdown', onPointerDown)
    dialogRef.value.addEventListener('pointerup', onPointerUp)
  }
})

onUnmounted(() => {
  if (dialogRef.value) {
    dialogRef.value.removeEventListener('pointerdown', onPointerDown)
    dialogRef.value.removeEventListener('pointerup', onPointerUp)
  }
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="command-dialog"
    closedby="any"
    aria-label="Command palette pencarian cepat"
    @close="handleClose"
  >
    <div class="palette-search">
      <Search class="palette-search-icon" :size="18" :stroke-width="1.5" aria-hidden="true" />
      <label for="command-palette-input" class="sr-only">Cari aksi, proyek, atau sertifikat</label>
      <input
        id="command-palette-input"
        ref="inputRef"
        v-model="query"
        type="text"
        class="palette-input"
        placeholder="Cari proyek, seksi, sertifikat, atau aksi..."
        autocomplete="off"
        enterkeyhint="search"
        @keydown="onInputKeydown"
      />
      <button
        type="button"
        class="palette-close"
        aria-label="Tutup command palette"
        @click="emit('close')"
      >
        <X :size="16" :stroke-width="1.5" aria-hidden="true" />
      </button>
    </div>

    <div class="palette-list" role="listbox">
      <template v-if="groupedItems.length > 0">
        <div v-for="group in groupedItems" :key="group.name" class="palette-group">
          <div class="palette-group-label mono">{{ group.name }}</div>
          <button
            v-for="item in group.items"
            :key="item.id"
            type="button"
            role="option"
            :aria-selected="activeIndex === item.flatIndex"
            :class="['palette-item', { active: activeIndex === item.flatIndex }]"
            @mouseenter="activeIndex = item.flatIndex"
            @click="selectItem(item)"
          >
            <component :is="item.icon" :size="16" :stroke-width="1.5" class="palette-item-icon" aria-hidden="true" />
            <span class="palette-item-label">{{ item.label }}</span>
            <span class="palette-item-hint mono">{{ item.hint }}</span>
          </button>
        </div>
      </template>
      <div v-else class="palette-empty">
        Tidak ada hasil untuk "{{ query }}"
      </div>
    </div>

    <div class="palette-footer mono">
      <span><kbd class="kbd">↑↓</kbd> navigasi</span>
      <span><kbd class="kbd">Enter</kbd> pilih</span>
      <span><kbd class="kbd">Esc</kbd> tutup</span>
    </div>
  </dialog>
</template>

<style scoped>
.palette-search {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-hairline);
}

.palette-search-icon {
  color: var(--accent-subtle-text);
  flex-shrink: 0;
}

.palette-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  font-family: inherit;
  font-size: 15px;
  color: var(--text-primary);
}

.palette-input:focus {
  outline: none;
}

.palette-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}

@media (hover: hover) and (pointer: fine) {
  .palette-close:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.palette-list {
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.palette-group-label {
  font-size: 12px;
  color: var(--text-muted);
  padding: 6px 10px 4px;
  letter-spacing: 0;
}

.palette-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 14px;
  text-align: left;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.palette-item.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 32%, transparent);
  color: var(--text-primary);
}

.palette-item-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.palette-item.active .palette-item-icon {
  color: var(--accent-subtle-text);
}

.palette-item-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette-item-hint {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.palette-empty {
  padding: 36px 16px;
  text-align: center;
  font-size: 14px;
  color: var(--text-muted);
}

.palette-footer {
  display: none;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  border-top: 1px solid var(--border-hairline);
  background-color: var(--bg-body);
  font-size: 11px;
  color: var(--text-muted);
}

@media (min-width: 768px) and (pointer: fine) {
  .palette-footer {
    display: flex;
  }
}

.palette-footer span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
