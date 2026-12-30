<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { Terminal, CornerDownLeft } from 'lucide-vue-next'
import {
  profileData,
  projectsData,
  skillsData,
  certificationsData
} from '../data/portfolioData.js'
import { usePet } from '../composables/usePet.js'
import { useSound } from '../composables/useSound.js'
import { useAmbientAudio } from '../composables/useAmbientAudio.js'

const emit = defineEmits(['toggle-theme', 'navigate', 'open-contact', 'open-lab'])

const {
  character,
  styleMode,
  accessory,
  dockMinimized,
  petMe,
  setCharacter,
  setAccessory,
  setStyleMode,
  setDockMinimized,
  toggleDockMinimized
} = usePet()

const { soundEnabled, setSoundEnabled, toggleSound } = useSound()
const {
  LOFI_TRACKS,
  ambientPlaying,
  currentTrack,
  startAmbient,
  stopAmbient,
  toggleAmbient,
  selectTrack,
  nextTrack,
  prevTrack
} = useAmbientAudio()

const inputRef = ref(null)
const outputRef = ref(null)
const currentInput = ref('')
const history = ref([])
const historyIndex = ref(-1)
const entries = ref([])

const quickCommands = ['help', 'whoami', 'awards', 'saferail', 'spirutwin', 'pet', 'theme']

let entrySeq = 0
const pushEntry = (cmd, lines, tone = 'default') => {
  entrySeq += 1
  entries.value.push({ id: entrySeq, cmd, lines, tone })
}

const scrollToBottom = async () => {
  await nextTick()
  if (outputRef.value) {
    outputRef.value.scrollTop = outputRef.value.scrollHeight
  }
}

const runCommand = async (raw) => {
  const input = raw.trim()
  if (!input) return

  const cmd = input.toLowerCase()
  history.value.unshift(input)
  historyIndex.value = -1
  currentInput.value = ''

  if (cmd === 'clear') {
    entries.value = []
    return
  }

  if (cmd === 'help') {
    pushEntry(input, [
      'Perintah yang tersedia:',
      '  whoami       - ringkasan profil Hanan Alghazali',
      '  awards       - prestasi nasional & internasional',
      '  projects     - daftar proyek & kolaborasi aktif',
      '  saferail     - buka simulasi SafeRail IoT & AI',
      '  spirutwin    - buka simulasi Digital Twin Spirulina (KMIPN VIII)',
      '  skills       - stack teknis per kategori',
      '  certs        - ringkasan 23 sertifikat & badges',
      '  contact      - email, LinkedIn, GitHub & Credly',
      '  cv           - cetak atau simpan CV ATS (PDF)',
      '  sound [opsi] - efek suara mekanis opt-in (on|off)',
      '  music [opsi] - putar Lo-Fi synth (on|off|next|prev|1-4)',
      '  go <laman>   - buka laman (beranda, proyek, jejak, sertifikasi, keahlian, kontak)',
      '  pet [opsi]   - atur Pet (astro|cat|slime|shiba|pixel|vector|crown|glasses|hat|none|toggle)',
      '  theme        - ganti tema gelap / terang',
      '  clear        - bersihkan layar terminal'
    ])
  } else if (cmd === 'saferail') {
    pushEntry(input, [
      'SafeRail v1.0 (WFK ICT Volunteer Program 2026)',
      'Arsitektur : HC-SR04 + IR Sensor + Servo D9 + AI Vision',
      'Membuka simulasi SafeRail IoT...'
    ], 'accent')
    emit('open-lab', 'saferail')
  } else if (cmd === 'spirutwin') {
    pushEntry(input, [
      'SpiruTwin (Juara 1 KMIPN VIII 2026 - Tim Tech Crusaders)',
      'Stack : Laravel 10 + MySQL + Bot Telegram Webhook + Digital Twin',
      'Membuka simulasi SpiruTwin...'
    ], 'accent')
    emit('open-lab', 'spirutwin')
  } else if (cmd === 'sound' || cmd.startsWith('sound ')) {
    const arg = cmd.split(/\s+/)[1] || ''
    if (!arg) {
      toggleSound()
      pushEntry(input, [`Efek suara mekanis ${soundEnabled.value ? 'aktif (Web Audio API).' : 'dinonaktifkan (mute).'}`], 'accent')
    } else if (arg === 'on') {
      setSoundEnabled(true)
      pushEntry(input, ['Efek suara mekanis aktif (Web Audio API).'], 'accent')
    } else if (arg === 'off') {
      setSoundEnabled(false)
      pushEntry(input, ['Efek suara dinonaktifkan (mute).'])
    } else {
      pushEntry(input, [`Opsi "${arg}" tidak dikenal. Gunakan: sound on | sound off.`], 'error')
    }
  } else if (cmd === 'music' || cmd.startsWith('music ')) {
    const arg = cmd.split(/\s+/)[1] || ''
    if (!arg) {
      toggleAmbient()
      pushEntry(
        input,
        [ambientPlaying.value ? `Lo-Fi aktif: ${currentTrack.value.title}.` : 'Musik Lo-Fi dijeda.'],
        ambientPlaying.value ? 'accent' : 'default'
      )
    } else if (arg === 'on') {
      startAmbient()
      pushEntry(input, [`Lo-Fi aktif: ${currentTrack.value.title}.`], 'accent')
    } else if (arg === 'off') {
      stopAmbient()
      pushEntry(input, ['Musik Lo-Fi dijeda.'])
    } else if (arg === 'next') {
      nextTrack({ fromAuto: true })
      pushEntry(input, [`Lagu berikutnya: ${currentTrack.value.title} (${currentTrack.value.subtitle}).`], 'accent')
    } else if (arg === 'prev') {
      prevTrack()
      if (!ambientPlaying.value) startAmbient()
      pushEntry(input, [`Lagu sebelumnya: ${currentTrack.value.title} (${currentTrack.value.subtitle}).`], 'accent')
    } else {
      const idx = /^[1-4]$/.test(arg) ? Number(arg) - 1 : -1
      const byId = LOFI_TRACKS.find((t) => t.id === arg)
      const target = idx >= 0 ? LOFI_TRACKS[idx] : byId
      if (target) {
        selectTrack(target.id, { autoPlay: true })
        pushEntry(input, [`Memutar Lo-Fi: ${target.title} (${target.subtitle}).`], 'accent')
      } else {
        pushEntry(input, [`Opsi "${arg}" tidak dikenal. Gunakan: music on | off | next | prev | 1-4.`], 'error')
      }
    }
  } else if (cmd === 'cv' || cmd === 'print') {
    pushEntry(input, ['Membuka dialog cetak CV ATS (PDF)...'], 'accent')
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print()
    }
  } else if (cmd === 'pet' || cmd.startsWith('pet ')) {
    const arg = cmd.split(/\s+/)[1] || ''
    if (!arg) {
      petMe()
      pushEntry(input, [
        `Antigravity Pet aktif: ${character.value} (${styleMode.value === 'pixel' ? '8-bit' : 'Vector'}, aks: ${accessory.value})`,
        'Opsi: astro|cat|slime|shiba|pixel|vector|crown|glasses|hat|none|toggle'
      ], 'accent')
    } else if (['astro', 'cat', 'slime', 'shiba'].includes(arg)) {
      setCharacter(arg)
      pushEntry(input, [`Karakter Antigravity Pet diganti ke ${arg}.`], 'accent')
    } else if (['crown', 'glasses', 'hat', 'none', 'polos'].includes(arg)) {
      setAccessory(arg)
      const label = arg === 'polos' ? 'none' : arg
      pushEntry(input, [`Aksesori Antigravity Pet diset ke ${label}.`], 'accent')
    } else if (arg === 'pixel' || arg === '8bit' || arg === 'vector') {
      setStyleMode(arg)
      pushEntry(input, [`Gaya render diganti ke ${arg === 'vector' ? 'Smooth Vector' : '8-bit Pixel Art'}.`], 'accent')
    } else if (arg === 'hide') {
      setDockMinimized(true)
      pushEntry(input, ['Dock Antigravity Pet disembunyikan.'])
    } else if (arg === 'show') {
      setDockMinimized(false)
      pushEntry(input, ['Dock Antigravity Pet ditampilkan.'], 'accent')
    } else if (arg === 'toggle') {
      toggleDockMinimized()
      pushEntry(input, [`Dock Antigravity Pet ${dockMinimized.value ? 'disembunyikan' : 'ditampilkan'}.`], 'accent')
    } else {
      pushEntry(
        input,
        [`Opsi "${arg}" tidak dikenal. Gunakan: astro, cat, slime, shiba, pixel, vector, crown, glasses, hat, none, hide, show, toggle.`],
        'error'
      )
    }
  } else if (cmd.startsWith('go ') || cmd.startsWith('open ')) {
    const dest = cmd.split(/\s+/)[1] || ''
    if (dest === 'kontak') {
      pushEntry(input, ['Membuka dialog kontak...'], 'accent')
      emit('open-contact')
    } else if (dest === 'beranda' || dest === 'proyek') {
      pushEntry(input, [`Membuka laman ${dest}...`], 'accent')
      emit('navigate', dest)
    } else if (dest === 'rekam-jejak' || dest === 'jejak' || dest === 'pengalaman') {
      pushEntry(input, ['Membuka Rekam Jejak (Pengalaman & Pendidikan)...'], 'accent')
      emit('navigate', 'rekam-jejak', { tab: 'pengalaman' })
    } else if (dest === 'sertifikasi' || dest === 'kredensial') {
      pushEntry(input, ['Membuka Rekam Jejak (Sertifikasi)...'], 'accent')
      emit('navigate', 'rekam-jejak', { tab: 'sertifikasi' })
    } else if (dest === 'keahlian') {
      pushEntry(input, ['Membuka Rekam Jejak (Keahlian)...'], 'accent')
      emit('navigate', 'rekam-jejak', { tab: 'keahlian' })
    } else {
      pushEntry(
        input,
        [`Laman "${dest}" tidak tersedia. Pilih: beranda, proyek, jejak, sertifikasi, keahlian, kontak.`],
        'error'
      )
    }
  } else if (cmd === 'whoami') {
    pushEntry(input, [
      `${profileData.name} (${profileData.institution})`,
      `Status   : ${profileData.status}`,
      `Lokasi   : ${profileData.location}`,
      `Fokus    : Fullstack Web, AI & Gemini, Google Cloud, Linux, IoT`
    ], 'accent')
  } else if (cmd === 'awards') {
    pushEntry(input, [
      '[1] Juara 1 KMIPN VIII 2026 - Cipta Inovasi TIK (Tim Tech Crusaders)',
      '[2] Best Presenter Team - WFK ICT Volunteer Program 2026 (SafeRail)',
      '[3] Siswa Tersertifikasi Gemini (Universitas) - Google for Education',
      '[4] Peserta Hackathon 303 (IMPHNEN, AMD & Netra Runtime) & Logicodix 2026'
    ], 'amber')
  } else if (cmd === 'projects') {
    pushEntry(
      input,
      projectsData.map((p, idx) => `[${idx + 1}] ${p.title} :: ${p.metrics}`)
    )
  } else if (cmd === 'skills') {
    pushEntry(
      input,
      skillsData.map((cat) => `- ${cat.category}: ${cat.items.map((i) => i.name).join(', ')}`)
    )
  } else if (cmd === 'certs') {
    const cloudCount = certificationsData.filter((c) => c.category === 'cloud-ai').length
    const compCount = certificationsData.filter((c) => c.category === 'competition').length
    const otherCount = certificationsData.filter((c) => c.category === 'other').length
    pushEntry(input, [
      `Total tersimpan : ${certificationsData.length} sertifikat & skill badges`,
      `Cloud & AI      : ${cloudCount} item (11 Google Cloud Badges + Gemini)`,
      `Kompetisi/Kom.  : ${compCount} item (KMIPN VIII, WFK ICT, Hackathon)`,
      `Lainnya         : ${otherCount} item (non-IT era kuliah)`
    ], 'emerald')
  } else if (cmd === 'contact') {
    pushEntry(input, [
      `Email    : ${profileData.email}`,
      `LinkedIn : ${profileData.linkedinDisplay}`,
      `GitHub   : ${profileData.githubDisplay}`,
      `Credly   : ${profileData.credlyDisplay}`
    ])
  } else if (cmd === 'theme') {
    emit('toggle-theme')
    pushEntry(input, ['Tema tampilan berhasil diganti.'], 'accent')
  } else {
    pushEntry(input, [`Perintah tidak dikenal: "${input}". Ketik "help" untuk daftar perintah.`], 'error')
  }

  await scrollToBottom()
}

const onKeydown = (event) => {
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (history.value.length === 0) return
    historyIndex.value = Math.min(history.value.length - 1, historyIndex.value + 1)
    currentInput.value = history.value[historyIndex.value]
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (historyIndex.value <= 0) {
      historyIndex.value = -1
      currentInput.value = ''
      return
    }
    historyIndex.value -= 1
    currentInput.value = history.value[historyIndex.value]
  }
}

const focusInput = () => {
  inputRef.value?.focus()
}

onMounted(() => {
  pushEntry('whoami', [
    `${profileData.name} · Mahasiswa Manajemen Informatika Poltesa`,
    `Juara 1 KMIPN VIII 2026 · 11 Google Cloud Badges · 23 Sertifikat`
  ], 'accent')
  pushEntry('status', [
    'Sistem siap. Pilih chip perintah di bawah atau ketik "help" lalu jalankan.'
  ])
})
</script>

<template>
  <section id="terminal" class="section terminal-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <h2 class="section-title">Terminal Interaktif</h2>
        <p class="section-subtitle">
          Jelajahi profil, prestasi, proyek, tema, dan Antigravity Pet langsung dari prompt mini ini
        </p>
      </div>

      <div class="terminal-window" data-reveal @click="focusInput">
        <div class="terminal-bar">
          <div class="window-dots" aria-hidden="true">
            <span class="dot dot-red"></span>
            <span class="dot dot-amber"></span>
            <span class="dot dot-green"></span>
          </div>
          <div class="window-title mono">
            <Terminal :size="14" :stroke-width="1.5" aria-hidden="true" />
            <span>hanan@poltesa:~</span>
          </div>
          <span class="window-hint mono">Ctrl+K untuk cari cepat</span>
        </div>

        <div ref="outputRef" class="terminal-output mono" role="log" aria-live="polite">
          <div v-for="entry in entries" :key="entry.id" class="term-entry">
            <div class="term-cmd">
              <span class="term-prompt">$</span>
              <span>{{ entry.cmd }}</span>
            </div>
            <div :class="['term-lines', 'tone-' + entry.tone]">
              <p v-for="(line, i) in entry.lines" :key="entry.id + '-' + i" class="term-line">
                {{ line }}
              </p>
            </div>
          </div>
        </div>

        <form class="terminal-input-row mono" @submit.prevent="runCommand(currentInput)">
          <label for="mini-terminal-input" class="sr-only">Masukkan perintah terminal</label>
          <span class="term-prompt">$</span>
          <input
            id="mini-terminal-input"
            ref="inputRef"
            v-model="currentInput"
            type="text"
            class="term-input"
            placeholder="Ketik help, projects, skills, theme..."
            autocomplete="off"
            autocapitalize="none"
            enterkeyhint="send"
            spellcheck="false"
            @keydown="onKeydown"
          />
          <button type="submit" class="term-run-btn" aria-label="Jalankan perintah">
            <CornerDownLeft :size="14" :stroke-width="1.5" aria-hidden="true" />
            <span>Run</span>
          </button>
        </form>

        <div class="terminal-chips" aria-label="Perintah cepat">
          <span class="chips-label mono">Cepat:</span>
          <button
            v-for="cmd in quickCommands"
            :key="cmd"
            type="button"
            class="quick-chip mono"
            @click.stop="runCommand(cmd)"
          >
            {{ cmd }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.terminal-section {
  background-color: transparent;
}

.terminal-window {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  background-color: var(--bg-surface);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  cursor: text;
}

.terminal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  background-color: var(--bg-raised);
  border-bottom: 1px solid var(--border-hairline);
}

.window-dots {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot-red { background-color: #ef4444; }
.dot-amber { background-color: var(--accent-amber); }
.dot-green { background-color: var(--success); }

.window-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.window-hint {
  display: none;
  font-size: 11px;
  color: var(--text-muted);
}

@media (min-width: 768px) and (pointer: fine) {
  .window-hint {
    display: inline;
  }
}

.terminal-output {
  max-height: 175px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 12.5px;
  line-height: 1.55;
}

@media (min-width: 768px) {
  .terminal-output {
    max-height: 280px;
    padding: 20px;
    gap: 14px;
    font-size: 13px;
  }
}

.term-cmd {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-primary);
  font-weight: 500;
}

.term-prompt {
  color: var(--accent);
  user-select: none;
}

.term-lines {
  margin-top: 4px;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.term-line {
  color: var(--text-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.tone-accent .term-line {
  color: var(--accent-subtle-text);
}

.tone-amber .term-line {
  color: var(--accent-amber);
}

.tone-emerald .term-line {
  color: var(--success);
}

.tone-error .term-line {
  color: var(--error);
}

.terminal-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-hairline);
  background-color: color-mix(in srgb, var(--bg-body) 72%, transparent);
}

@media (min-width: 768px) {
  .terminal-input-row {
    padding: 12px 20px;
  }
}

.term-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  padding: 6px 0;
}

.term-input:focus {
  outline: none;
}

.term-run-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background-color: var(--accent-subtle);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  border-radius: var(--radius-sm);
  color: var(--accent-subtle-text);
  font-family: inherit;
  font-size: 12px;
  transition: background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .term-run-btn:hover {
    background-color: color-mix(in srgb, var(--accent) 24%, transparent);
  }
}

.terminal-chips {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
}

.terminal-chips::-webkit-scrollbar {
  display: none;
}

@media (min-width: 768px) {
  .terminal-chips {
    flex-wrap: wrap;
    overflow-x: visible;
    padding: 12px 20px;
  }
}

.chips-label {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.quick-chip {
  flex-shrink: 0;
  font-size: 12px;
  padding: 6px 10px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.quick-chip:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .quick-chip:hover {
    border-color: var(--accent);
    color: var(--accent-subtle-text);
    background-color: var(--accent-subtle);
  }
}
</style>
