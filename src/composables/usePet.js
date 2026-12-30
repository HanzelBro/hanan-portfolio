import { ref } from 'vue'
import { useSound } from './useSound.js'

const { playChirp, playClick } = useSound()

export const PET_CHARACTERS = [
  { id: 'astro', label: 'Astro-Bot', short: 'Astro', role: 'AI & Cloud companion' },
  { id: 'cat', label: 'Cat', short: 'Cat', role: 'Night coding buddy' },
  { id: 'slime', label: 'Slime', short: 'Slime', role: 'Spring physics mascot' },
  { id: 'shiba', label: 'Fox Shiba', short: 'Shiba', role: 'Campus sprint buddy' }
]

export const PET_ACCESSORIES = [
  { id: 'none', label: 'Tanpa', short: 'Polos' },
  { id: 'glasses', label: 'Kacamata', short: 'Kacamata' },
  { id: 'crown', label: 'Mahkota', short: 'Mahkota' },
  { id: 'hat', label: 'Topi', short: 'Topi' }
]

const VALID_CHARACTERS = new Set(PET_CHARACTERS.map((c) => c.id))
const VALID_ACCESSORIES = new Set(PET_ACCESSORIES.map((a) => a.id))

const PET_LINES = [
  'Mode fokus aktif · ~12 MB RAM saja',
  'Lagi meninjau portofolio Hanan?',
  'Coba ganti ke mode 8-bit Pixel Art',
  'Ketik "pet shiba" di terminal bawah',
  'Juara 1 KMIPN VIII 2026 siap diajak diskusi',
  '11 Google Cloud Badges terverifikasi di Credly'
]

const STACK_NOTES = {
  'Vue.js': 'Dipakai membangun antarmuka reaktif portofolio ini tanpa overhead berlebih.',
  'Node.js': 'Runtime utama untuk plugin Antigravity Pet, script otomasi, dan backend.',
  'JavaScript': 'Bahasa harian untuk web fullstack, tooling CLI, dan ekosistem plugin.',
  'Google Cloud': '11 Skill Badges terverifikasi di Credly, dari serverless sampai BigQuery.',
  'Gemini AI': 'Eksplorasi prototipe AI di Google AI Studio dan sertifikasi Gemini Universitas.',
  'Linux Server': 'Mendalami administrasi layanan server, SSH, dan lingkungan kerja berbasis Linux.',
  'CI/CD Pipelines': 'Alur build dan deployment otomatis berbasis Google Cloud Skill Badge CI/CD.',
  'Arduino & IoT': 'Diterapkan pada prototipe SafeRail di WFK ICT Volunteer Program 2026.',
  'Win32 / GDI+': 'Overlay native ringan untuk Antigravity Pet di Windows tanpa Electron.',
  'BigQuery': 'Data warehouse dan kueri analitik skala besar dari Google Cloud Skill Badge.',
  'Cloud Run': 'Deployment layanan serverless container dengan Cloud Run Functions.',
  'Git & GitHub': 'Kontrol versi harian dan manajemen rilis open source Antigravity Pet.'
}

// Module-scoped singleton state shared across Hero, Dock, Featured Card, Marquee, Terminal, and App
const character = ref('astro')
const styleMode = ref('vector') // 'vector' | 'pixel'
const accessory = ref('none') // 'none' | 'glasses' | 'crown' | 'hat'
const mood = ref('idle') // 'idle' | 'happy' | 'excited' | 'curious'
const bubble = ref('Sentuh aku atau ganti mode Vector / 8-bit')
const petCount = ref(0)
const dockMinimized = ref(false)
const jumpSignal = ref(0)
const bubbleTick = ref(0)

let moodTimer = null

const say = (text, nextMood = 'curious', durationMs = 4200) => {
  bubble.value = text
  mood.value = nextMood
  bubbleTick.value += 1
  if (moodTimer) clearTimeout(moodTimer)
  moodTimer = setTimeout(() => {
    mood.value = 'idle'
    moodTimer = null
  }, durationMs)
}

const triggerJump = () => {
  jumpSignal.value += 1
}

const petMe = () => {
  petCount.value += 1
  triggerJump()
  playChirp()
  const line = PET_LINES[(petCount.value - 1) % PET_LINES.length]
  say(line, 'happy', 3800)
}

const setCharacter = (id, silent = false) => {
  const normalized = String(id || '').toLowerCase()
  if (!VALID_CHARACTERS.has(normalized)) return false
  character.value = normalized
  triggerJump()
  if (!silent) {
    playClick()
    const info = PET_CHARACTERS.find((c) => c.id === normalized)
    if (info) {
      say(`${info.label} aktif · ${info.role}`, 'excited', 3800)
    }
  }
  return true
}

const cycleCharacter = () => {
  const idx = PET_CHARACTERS.findIndex((c) => c.id === character.value)
  const next = PET_CHARACTERS[(idx + 1) % PET_CHARACTERS.length]
  setCharacter(next.id)
}

const setAccessory = (id, silent = false) => {
  const raw = String(id || '').toLowerCase()
  const normalized = raw === 'polos' ? 'none' : raw
  if (!VALID_ACCESSORIES.has(normalized)) return false
  accessory.value = normalized
  triggerJump()
  if (!silent) {
    playClick()
    const info = PET_ACCESSORIES.find((a) => a.id === normalized)
    say(
      normalized === 'none'
        ? 'Aksesori dilepas'
        : `Aksesori ${info?.label || normalized} terpasang`,
      'happy',
      3200
    )
  }
  return true
}

const cycleAccessory = () => {
  const idx = PET_ACCESSORIES.findIndex((a) => a.id === accessory.value)
  const next = PET_ACCESSORIES[(idx + 1) % PET_ACCESSORIES.length]
  setAccessory(next.id)
}

const setStyleMode = (mode) => {
  const next = mode === 'pixel' || mode === '8bit' ? 'pixel' : 'vector'
  styleMode.value = next
  triggerJump()
  playClick()
  say(next === 'pixel' ? 'Mode 8-bit Pixel Art aktif' : 'Mode Smooth Vector aktif', 'happy', 3200)
}

const toggleStyleMode = () => {
  setStyleMode(styleMode.value === 'vector' ? 'pixel' : 'vector')
}

const setDockMinimized = (val) => {
  dockMinimized.value = Boolean(val)
}

const toggleDockMinimized = () => {
  dockMinimized.value = !dockMinimized.value
  if (!dockMinimized.value) {
    triggerJump()
    say('Kembali standby di pojok kanan bawah', 'happy', 3000)
  }
}

const reactToRoute = (pageId, tabId = null) => {
  if (pageId === 'proyek') {
    say('6 karya pilihan. Buka proyek untuk baca detail teknis', 'curious', 4000)
  } else if (pageId === 'rekam-jejak') {
    if (tabId === 'sertifikasi') {
      say('23 sertifikat dan 11 Google Cloud Badges terverifikasi', 'happy', 4000)
    } else if (tabId === 'keahlian') {
      say('Pilih baris keahlian untuk melihat konteks penerapannya', 'curious', 4000)
    } else {
      say('Jejak UKIMORA, KMIPN VIII, dan WFK ICT Volunteer 2026', 'curious', 4000)
    }
  } else {
    say('Kembali ke beranda. Coba ketik "pet" di terminal', 'idle', 3800)
  }
}

const reactToProject = (project) => {
  if (!project) return
  triggerJump()
  if (project.id === 1) {
    say('Itu aku versi desktop Win32 native (~12 MB RAM)', 'excited', 4400)
  } else if (project.id === 2) {
    say('SpiruTwin: Juara 1 KMIPN VIII 2026 bersama Tim Tech Crusaders', 'happy', 4200)
  } else if (project.id === 3) {
    say('Prototipe SafeRail IoT Arduino + AI di Jember', 'curious', 4200)
  } else if (project.id === 4) {
    say('Sprint 6 hari Hackathon 303 IMPHNEN x AMD', 'curious', 4200)
  } else if (project.id === 5) {
    say('SocratesRead: literasi kritis AI Coach Athena di Logicodix 2026', 'curious', 4200)
  } else if (project.id === 6) {
    say('JageSambas: WebGIS peringatan dini banjir 193 desa di Sambas', 'curious', 4200)
  } else {
    say(`Membuka detail ${project.title}`, 'curious', 3600)
  }
}

const reactToTheme = (theme) => {
  triggerJump()
  say(
    theme === 'light'
      ? 'Mode terang aktif · kontras kertas drafting'
      : 'Mode gelap aktif · nyaman buat kerja fokus',
    'happy',
    3200
  )
}

const reactToStack = (item) => {
  if (!item) return
  triggerJump()
  const note = STACK_NOTES[item.name] || `${item.name} (${item.tag})`
  say(`${item.name}: ${note}`, 'curious', 4600)
  return note
}

export const getStackNote = (name) => STACK_NOTES[name] || ''

export const usePet = () => ({
  PET_CHARACTERS,
  PET_ACCESSORIES,
  character,
  styleMode,
  accessory,
  mood,
  bubble,
  petCount,
  dockMinimized,
  jumpSignal,
  bubbleTick,
  say,
  triggerJump,
  petMe,
  setCharacter,
  cycleCharacter,
  setAccessory,
  cycleAccessory,
  setStyleMode,
  toggleStyleMode,
  setDockMinimized,
  toggleDockMinimized,
  reactToRoute,
  reactToProject,
  reactToTheme,
  reactToStack
})
