<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useClipboard } from '@vueuse/core'
import {
  ArrowUpRight,
  Copy,
  Check,
  MapPin,
  Search,
  Printer
} from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'
import { usePet } from '../composables/usePet.js'
import { useSound } from '../composables/useSound.js'
import AntigravityPetCanvas from './AntigravityPetCanvas.vue'

const emit = defineEmits(['open-palette', 'navigate', 'open-contact'])

const {
  PET_CHARACTERS,
  character,
  styleMode,
  accessory,
  mood,
  bubble,
  jumpSignal,
  petMe,
  setCharacter,
  toggleStyleMode,
  say,
  triggerJump
} = usePet()

const { playClick } = useSound()

const handlePrintCv = () => {
  playClick()
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print()
  }
}

const { copy, copied } = useClipboard({
  source: () => profileData.email,
  copiedDuring: 2000
})

const activeRoleIndex = ref(0)
const displayedRole = ref(profileData.roles[0] || '')
const isDeleting = ref(false)
let typeTimer = null
let reducedMotion = false

const ROLE_NOTES = {
  'Fullstack Web Developer': 'Fokus web fullstack dengan Vue, Node.js, dan basis data relasional.',
  'AI & Gemini Integrator': 'Tersertifikasi Gemini Universitas & aktif bereksperimen di Google AI Studio.',
  'Google Cloud Builder': '11 Google Cloud Skill Badges terverifikasi di Credly.',
  'Linux & IoT Tinkerer': 'Administrasi server Linux dan proyek SafeRail IoT Arduino + AI.'
}

const clearTypeTimer = () => {
  if (typeTimer !== null) {
    clearTimeout(typeTimer)
    typeTimer = null
  }
}

const scheduleTypeTick = (delay) => {
  clearTypeTimer()
  typeTimer = setTimeout(runTypeTick, delay)
}

const runTypeTick = () => {
  if (reducedMotion) return
  const fullRole = profileData.roles[activeRoleIndex.value] || ''
  if (!isDeleting.value) {
    if (displayedRole.value.length < fullRole.length) {
      displayedRole.value = fullRole.slice(0, displayedRole.value.length + 1)
      scheduleTypeTick(58)
    } else {
      isDeleting.value = true
      scheduleTypeTick(2100)
    }
  } else {
    if (displayedRole.value.length > 0) {
      displayedRole.value = displayedRole.value.slice(0, -1)
      scheduleTypeTick(32)
    } else {
      isDeleting.value = false
      activeRoleIndex.value = (activeRoleIndex.value + 1) % profileData.roles.length
      scheduleTypeTick(280)
    }
  }
}

const advanceRole = () => {
  clearTypeTimer()
  const total = profileData.roles.length
  if (total === 0) return
  activeRoleIndex.value = (activeRoleIndex.value + 1) % total
  const nextRole = profileData.roles[activeRoleIndex.value] || ''
  displayedRole.value = nextRole
  isDeleting.value = true
  playClick()
  triggerJump()
  say(ROLE_NOTES[nextRole] || nextRole, 'curious', 3600)
  if (!reducedMotion) {
    scheduleTypeTick(2400)
  }
}

watch(
  () => profileData.roles.join('|'),
  () => {
    clearTypeTimer()
    activeRoleIndex.value = 0
    displayedRole.value = profileData.roles[0] || ''
    isDeleting.value = true
    if (!reducedMotion && profileData.roles.length > 0) {
      scheduleTypeTick(2100)
    }
  }
)

onMounted(() => {
  reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const initialRole = profileData.roles[0] || ''
  displayedRole.value = initialRole
  if (!reducedMotion) {
    isDeleting.value = true
    scheduleTypeTick(2100)
  }
})

onUnmounted(() => {
  clearTypeTimer()
})
</script>

<template>
  <section id="tentang" class="hero-section">
    <div class="hero-backdrop" aria-hidden="true">
      <div class="hero-grid-accent"></div>
      <div class="hero-wash-accent"></div>
    </div>

    <div class="container hero-container">
      <div class="hero-content">
        <div class="hero-meta-row">
          <span class="status-meta">
            <span class="status-dot" aria-hidden="true"></span>
            <span>Terbuka untuk kolaborasi & proyek</span>
          </span>
          <span class="location-meta mono">
            <MapPin :size="13" :stroke-width="1.5" aria-hidden="true" />
            <span>Sambas, Kalbar</span>
          </span>
        </div>

        <h1 class="hero-title">{{ profileData.name }}</h1>

        <button
          type="button"
          class="role-typewriter mono"
          :aria-label="'Fokus peran: ' + (profileData.roles[activeRoleIndex] || '') + '. Pilih untuk mengganti peran berikutnya.'"
          title="Ganti peran berikutnya"
          @click="advanceRole"
        >
          <span class="tw-prompt" aria-hidden="true">&gt;_</span>
          <span class="tw-text">{{ displayedRole }}</span>
          <span class="tw-cursor" aria-hidden="true"></span>
        </button>

        <p class="hero-bio">{{ profileData.bio }}</p>

        <div class="hero-actions">
          <a
            href="#/proyek"
            class="btn btn-primary"
            @click.prevent="emit('navigate', 'proyek')"
          >
            <span>Lihat Proyek</span>
            <ArrowUpRight :size="16" :stroke-width="1.75" aria-hidden="true" />
          </a>
          <button
            type="button"
            class="btn btn-secondary"
            @click="emit('open-contact')"
          >
            Hubungi Saya
          </button>
        </div>

        <div class="profile-links" aria-label="Tautan profil dan aksi cepat">
          <a
            :href="profileData.linkedin"
            target="_blank"
            rel="noopener noreferrer"
            class="quiet-link"
          >
            <span>LinkedIn</span>
            <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
          </a>
          <a
            :href="profileData.github"
            target="_blank"
            rel="noopener noreferrer"
            class="quiet-link"
          >
            <span>GitHub</span>
            <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
          </a>
          <a
            :href="profileData.credly"
            target="_blank"
            rel="noopener noreferrer"
            class="quiet-link"
          >
            <span>Credly</span>
            <ArrowUpRight :size="14" :stroke-width="1.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            class="quiet-link quiet-link-btn hero-copy-email-link"
            :aria-label="copied ? 'Email tersalin ke papan klip' : 'Salin alamat email'"
            @click="copy()"
          >
            <Check v-if="copied" :size="14" :stroke-width="1.5" aria-hidden="true" />
            <Copy v-else :size="14" :stroke-width="1.5" aria-hidden="true" />
            <span>{{ copied ? 'Email tersalin' : 'Salin email' }}</span>
          </button>
          <button
            type="button"
            class="quiet-link quiet-link-btn"
            @click="handlePrintCv"
          >
            <Printer :size="14" :stroke-width="1.5" aria-hidden="true" />
            <span>Cetak CV (PDF)</span>
          </button>
          <button
            type="button"
            class="quiet-link quiet-link-btn desktop-only-link"
            @click="emit('open-palette')"
          >
            <Search :size="14" :stroke-width="1.5" aria-hidden="true" />
            <kbd class="kbd">Ctrl K</kbd>
          </button>
        </div>

        <nav class="facts-strip" aria-label="Ringkasan fakta terverifikasi">
          <a
            href="#/proyek"
            class="fact-link"
            @click.prevent="emit('navigate', 'proyek', { projectQuery: 'KMIPN' })"
          >
            <span class="fact-value mono">Juara 1</span>
            <span class="fact-label">KMIPN VIII 2026</span>
          </a>
          <a
            href="#/rekam-jejak?tab=sertifikasi"
            class="fact-link"
            @click.prevent="emit('navigate', 'rekam-jejak', { tab: 'sertifikasi' })"
          >
            <span class="fact-value mono">11</span>
            <span class="fact-label">Google Cloud Badges</span>
          </a>
          <a
            href="#/rekam-jejak?tab=sertifikasi"
            class="fact-link"
            @click.prevent="emit('navigate', 'rekam-jejak', { tab: 'sertifikasi' })"
          >
            <span class="fact-value mono">23</span>
            <span class="fact-label">Sertifikat</span>
          </a>
          <a
            href="#/rekam-jejak"
            class="fact-link"
            @click.prevent="emit('navigate', 'rekam-jejak', { tab: 'pengalaman' })"
          >
            <span class="fact-value mono">820</span>
            <span class="fact-label">Skor TOEIC</span>
          </a>
        </nav>
      </div>

      <aside class="hero-visual" aria-label="Potret dan demo langsung Antigravity Pet">
        <div class="hero-portrait-stage">
          <div class="portrait-frame">
            <img
              :src="profileData.avatar"
              :alt="'Foto profil ' + profileData.name"
              class="portrait-img"
              width="420"
              height="440"
            />
          </div>

          <div class="portrait-caption">
            <p class="caption-name">{{ profileData.name }}</p>
            <p class="caption-sub">Manajemen Informatika · Politeknik Negeri Sambas (Semester 3)</p>
          </div>

          <div class="pet-inline-strip" aria-label="Demo langsung Antigravity Pet">
            <div class="pet-row">
              <AntigravityPetCanvas
                :character="character"
                :style-mode="styleMode"
                :accessory="accessory"
                :mood="mood"
                :jump-signal="jumpSignal"
                :size="64"
                @pet="petMe"
              />
              <div class="pet-info">
                <div class="pet-header-line">
                  <span class="pet-title">Antigravity Pet</span>
                  <span class="pet-badge mono">Live</span>
                </div>
                <p class="pet-bubble-inline" role="status" aria-live="polite">
                  {{ bubble }}
                </p>
              </div>
            </div>

            <div class="pet-controls-bar">
              <div class="pet-char-group" role="group" aria-label="Pilih karakter pet">
                <button
                  v-for="ch in PET_CHARACTERS"
                  :key="ch.id"
                  type="button"
                  :class="['pet-ctrl-btn', { active: character === ch.id }]"
                  :aria-pressed="character === ch.id"
                  @click="setCharacter(ch.id)"
                >
                  {{ ch.short }}
                </button>
              </div>
              <button
                type="button"
                class="pet-ctrl-btn pet-mode-btn mono"
                :aria-pressed="styleMode === 'pixel'"
                @click="toggleStyleMode"
              >
                {{ styleMode === 'pixel' ? '8-bit' : 'Vector' }}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.hero-section {
  position: relative;
  overflow: clip;
  padding: 40px 0 48px;
  border-bottom: 1px solid var(--border-hairline);
}

.hero-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.hero-grid-accent {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--border-strong) 34%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--border-strong) 34%, transparent) 1px, transparent 1px);
  background-size: 40px 40px;
  -webkit-mask-image: radial-gradient(ellipse 78% 72% at 62% 38%, #000 18%, transparent 82%);
  mask-image: radial-gradient(ellipse 78% 72% at 62% 38%, #000 18%, transparent 82%);
}

.hero-wash-accent {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse 52% 48% at 74% 26%,
    color-mix(in srgb, var(--accent) 10%, transparent),
    transparent 72%
  );
}

@media (min-width: 960px) {
  .hero-section {
    padding: 64px 0 72px;
  }
}

.hero-container {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr;
  gap: 36px;
  align-items: center;
}

@media (min-width: 960px) {
  .hero-container {
    grid-template-columns: 1.15fr 0.85fr;
    gap: 56px;
  }
}

.hero-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  margin-bottom: 16px;
  font-size: 13px;
}

.status-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--success);
  box-shadow: 0 0 0 3px var(--success-bg);
  flex-shrink: 0;
}

.location-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.hero-title {
  font-family: var(--font-display);
  font-size: clamp(38px, 5.5vw, 56px);
  font-weight: 600;
  line-height: 1.04;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.role-typewriter {
  display: inline-flex;
  align-items: center;
  gap: 0.48em;
  min-height: 36px;
  max-width: 100%;
  padding: 2px 0;
  margin-bottom: 18px;
  background: transparent;
  border: none;
  font-size: clamp(16px, 2.2vw, 21px);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
  text-align: left;
  transition: opacity var(--dur-fast) var(--ease-out);
}

.role-typewriter:active {
  opacity: 0.78;
}

@media (hover: hover) and (pointer: fine) {
  .role-typewriter:hover .tw-text {
    color: var(--accent-hover);
  }
}

.tw-prompt {
  color: var(--accent-amber);
  font-weight: 600;
  flex-shrink: 0;
}

.tw-text {
  color: var(--accent-subtle-text);
  min-height: 1.3em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color var(--dur-fast) var(--ease-out);
}

.tw-cursor {
  display: inline-block;
  width: 0.56em;
  height: 1.05em;
  background-color: var(--accent);
  flex-shrink: 0;
  animation: tw-blink 1.05s steps(1, end) infinite;
}

@keyframes tw-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .tw-cursor {
    animation: none;
    opacity: 0.85;
  }
}

.hero-bio {
  font-size: 15px;
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: 58ch;
  padding-left: 14px;
  border-left: 2px solid color-mix(in srgb, var(--accent) 45%, transparent);
  margin-bottom: 24px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.profile-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-bottom: 28px;
}

.quiet-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--text-muted);
  min-height: 32px;
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .quiet-link:hover {
    color: var(--accent-subtle-text);
  }
}

.hero-copy-email-link {
  display: none;
}

@media (min-width: 640px) {
  .hero-copy-email-link {
    display: inline-flex;
  }
}

.desktop-only-link {
  display: none;
}

@media (min-width: 768px) and (pointer: fine) {
  .desktop-only-link {
    display: inline-flex;
  }
}

.quiet-link-btn {
  background: transparent;
  border: none;
  padding: 0;
  font-family: inherit;
}

.facts-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
  padding: 16px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
  max-width: 560px;
}

@media (min-width: 540px) {
  .facts-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
  }
}

.fact-link {
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: inherit;
  transition: color var(--dur-fast) var(--ease-out);
}

@media (min-width: 540px) {
  .fact-link {
    padding: 0 14px;
    border-right: 1px solid var(--border-hairline);
  }

  .fact-link:first-child {
    padding-left: 0;
  }

  .fact-link:last-child {
    border-right: none;
    padding-right: 0;
  }
}

.fact-value {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.2;
  transition: color var(--dur-fast) var(--ease-out);
}

.fact-label {
  font-size: 12px;
  color: var(--text-muted);
}

@media (hover: hover) and (pointer: fine) {
  .fact-link:hover .fact-value {
    color: var(--accent-subtle-text);
  }
}

/* Open Portrait Frame & Inline Live Pet Strip */
.hero-visual {
  display: flex;
  justify-content: center;
}

@media (min-width: 960px) {
  .hero-visual {
    justify-content: flex-end;
  }
}

.hero-portrait-stage {
  position: relative;
  width: 100%;
  max-width: 392px;
  display: flex;
  flex-direction: column;
}

@media (min-width: 540px) {
  .hero-portrait-stage::before,
  .hero-portrait-stage::after {
    content: "";
    position: absolute;
    width: 14px;
    height: 14px;
    border-color: color-mix(in srgb, var(--accent) 55%, var(--border-strong));
    border-style: solid;
    pointer-events: none;
    z-index: 2;
  }

  .hero-portrait-stage::before {
    top: -7px;
    left: -7px;
    border-width: 1.5px 0 0 1.5px;
  }

  .hero-portrait-stage::after {
    right: -7px;
    top: -7px;
    border-width: 1.5px 1.5px 0 0;
  }
}

.portrait-frame {
  aspect-ratio: 4 / 4.2;
  overflow: hidden;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
}

.portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 18%;
  display: block;
}

.portrait-caption {
  padding: 12px 2px;
  border-bottom: 1px solid var(--border-hairline);
}

.caption-name {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.caption-sub {
  font-size: 12px;
  color: var(--text-muted);
}

.pet-inline-strip {
  padding: 14px 2px 4px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pet-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pet-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pet-header-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pet-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.pet-badge {
  font-size: 11px;
  color: var(--accent-subtle-text);
  background-color: var(--accent-subtle);
  padding: 2px 6px;
  border-radius: var(--radius-xs);
}

.pet-bubble-inline {
  font-size: 12px;
  line-height: 1.45;
  color: var(--text-secondary);
}

.pet-controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pet-char-group {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.pet-ctrl-btn {
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  height: 30px;
  padding: 0 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.pet-ctrl-btn:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .pet-ctrl-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.pet-ctrl-btn.active,
.pet-mode-btn[aria-pressed="true"] {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.pet-mode-btn {
  flex-shrink: 0;
  font-size: 11px;
}
</style>
