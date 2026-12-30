<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useClipboard } from '@vueuse/core'
import gsap from 'gsap'
import {
  ArrowUpRight,
  Copy,
  Check,
  MapPin,
  Terminal,
  Trophy,
  Cloud,
  Sparkles,
  Search
} from 'lucide-vue-next'
import InteractiveCard from './InteractiveCard.vue'
import { profileData } from '../data/portfolioData.js'

const emit = defineEmits(['open-palette', 'navigate', 'open-contact'])

const { copy, copied } = useClipboard({
  source: () => profileData.email,
  copiedDuring: 2000
})

const typedRole = ref(profileData.roles[0])
const countBadges = ref(0)
const countToeic = ref(0)
const countCerts = ref(0)

let roleTimer = null
let roleIdx = 0
let charIdx = profileData.roles[0].length
let isDeleting = true
let gsapCtx = null

const stepTyping = () => {
  const target = profileData.roles[roleIdx]
  if (isDeleting) {
    charIdx -= 1
    typedRole.value = target.slice(0, charIdx)
    if (charIdx <= 0) {
      isDeleting = false
      roleIdx = (roleIdx + 1) % profileData.roles.length
      roleTimer = setTimeout(stepTyping, 280)
      return
    }
    roleTimer = setTimeout(stepTyping, 34)
  } else {
    charIdx += 1
    typedRole.value = target.slice(0, charIdx)
    if (charIdx >= target.length) {
      isDeleting = true
      roleTimer = setTimeout(stepTyping, 1800)
      return
    }
    roleTimer = setTimeout(stepTyping, 56)
  }
}

onMounted(() => {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (prefersReduced) {
    countBadges.value = 11
    countToeic.value = 820
    countCerts.value = 23
    return
  }

  roleTimer = setTimeout(stepTyping, 1500)

  const counters = { badges: 0, toeic: 0, certs: 0 }
  gsapCtx = gsap.context(() => {
    gsap.to(counters, {
      badges: 11,
      toeic: 820,
      certs: 23,
      duration: 1.35,
      delay: 0.2,
      ease: 'power3.out',
      onUpdate: () => {
        countBadges.value = Math.round(counters.badges)
        countToeic.value = Math.round(counters.toeic)
        countCerts.value = Math.round(counters.certs)
      }
    })
  })
})

onUnmounted(() => {
  if (roleTimer) clearTimeout(roleTimer)
  if (gsapCtx) gsapCtx.revert()
})
</script>

<template>
  <section id="tentang" class="hero-section">
    <div class="container hero-container">
      <div class="hero-content">
        <div class="hero-badges-row">
          <span class="status-pill">
            <span class="status-dot" aria-hidden="true"></span>
            <span>Terbuka untuk kolaborasi & proyek</span>
          </span>
          <span class="location-pill mono">
            <MapPin :size="13" :stroke-width="1.5" aria-hidden="true" />
            <span>Sambas, Kalbar</span>
          </span>
        </div>

        <h1 class="hero-title">
          Hanan <span class="title-accent">Alghazali</span>
        </h1>

        <p class="hero-role-line mono" aria-live="polite">
          <span class="role-prefix">&gt;_</span>
          <span class="role-text">{{ typedRole }}</span>
          <span class="role-caret" aria-hidden="true"></span>
        </p>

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
          <a
            href="#terminal"
            class="btn btn-outline hero-terminal-btn"
            @click.prevent="emit('navigate', 'beranda', { scrollToId: 'terminal' })"
          >
            <Terminal :size="15" :stroke-width="1.5" aria-hidden="true" />
            <span>Terminal</span>
          </a>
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
            class="quiet-link quiet-link-btn desktop-only-link"
            @click="emit('open-palette')"
          >
            <Search :size="14" :stroke-width="1.5" aria-hidden="true" />
            <span>Ctrl+K</span>
          </button>
        </div>

        <div class="hero-metrics" aria-label="Ringkasan capaian">
          <div class="metric-item">
            <span class="metric-num mono">{{ countBadges }}</span>
            <span class="metric-lbl">Cloud Badges</span>
          </div>
          <div class="metric-item">
            <span class="metric-num mono">{{ countToeic }}</span>
            <span class="metric-lbl">Skor TOEIC</span>
          </div>
          <div class="metric-item">
            <span class="metric-num mono">{{ countCerts }}</span>
            <span class="metric-lbl">Sertifikat</span>
          </div>
          <div class="metric-item metric-highlight">
            <span class="metric-num mono">Juara 1</span>
            <span class="metric-lbl">KMIPN VIII</span>
          </div>
        </div>
      </div>

      <aside class="hero-visual" aria-label="Potret dan sorotan prestasi">
        <div class="portrait-stage">
          <div class="portrait-ring" aria-hidden="true"></div>

          <InteractiveCard class="portrait-card" :max-tilt="6">
            <div class="portrait-frame">
              <img
                :src="profileData.avatar"
                :alt="'Foto profil ' + profileData.name"
                class="portrait-img"
                width="420"
                height="440"
              />
              <div class="portrait-vignette" aria-hidden="true"></div>
              <span class="portrait-corner-tag mono">POLTESA · SEM 3</span>
            </div>
            <div class="portrait-caption">
              <div>
                <p class="caption-name">{{ profileData.name }}</p>
                <p class="caption-sub">Manajemen Informatika · Politeknik Negeri Sambas</p>
              </div>
              <span class="caption-dot" aria-hidden="true"></span>
            </div>
          </InteractiveCard>

          <div class="floating-badge float-top-right tone-amber">
            <Trophy :size="15" :stroke-width="1.75" aria-hidden="true" />
            <span>Juara 1 KMIPN VIII</span>
          </div>

          <div class="floating-badge float-mid-left tone-teal">
            <Cloud :size="15" :stroke-width="1.75" aria-hidden="true" />
            <span>11 Google Cloud Badges</span>
          </div>

          <div class="floating-badge float-bottom-right tone-emerald">
            <Sparkles :size="15" :stroke-width="1.75" aria-hidden="true" />
            <span>Antigravity Pet · Open Source</span>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.hero-section {
  position: relative;
  padding: 56px 0 68px;
  border-bottom: 1px solid var(--border-hairline);
  overflow: clip;
}

@media (min-width: 960px) {
  .hero-section {
    padding: 84px 0 92px;
  }
}

.hero-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 48px;
  align-items: center;
}

@media (min-width: 960px) {
  .hero-container {
    grid-template-columns: 1.15fr 0.85fr;
    gap: 56px;
  }
}

.hero-badges-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.status-pill,
.location-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  background-color: color-mix(in srgb, var(--bg-card) 82%, transparent);
  border: 1px solid var(--border-hairline);
  backdrop-filter: blur(8px);
}

.status-pill {
  color: var(--text-primary);
}

.location-pill {
  color: var(--text-muted);
}

.status-dot {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--success);
  flex-shrink: 0;
}

.status-dot::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  background-color: var(--success);
  opacity: 0.45;
  animation: status-pulse 2s ease-out infinite;
}

@keyframes status-pulse {
  0% { transform: scale(0.7); opacity: 0.55; }
  100% { transform: scale(2); opacity: 0; }
}

.hero-title {
  font-family: var(--font-display);
  font-size: clamp(40px, 6vw, 60px);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  margin-bottom: 14px;
}

.title-accent {
  background: linear-gradient(120deg, var(--accent) 0%, var(--accent-cyan) 55%, var(--accent-amber) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero-role-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  font-size: 16px;
  font-weight: 500;
  color: var(--accent-subtle-text);
  margin-bottom: 18px;
}

.role-prefix {
  color: var(--accent-amber);
}

.role-caret {
  display: inline-block;
  width: 8px;
  height: 18px;
  background-color: var(--accent);
  animation: caret-blink 1s steps(1) infinite;
}

@keyframes caret-blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.hero-bio {
  font-size: 15px;
  line-height: 1.68;
  color: var(--text-secondary);
  max-width: 560px;
  margin-bottom: 28px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 22px;
}

.profile-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
  margin-bottom: 28px;
}

.quiet-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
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

.hero-terminal-btn,
.hero-copy-email-link {
  display: none;
}

@media (min-width: 640px) {
  .hero-terminal-btn,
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

.hero-metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  row-gap: 14px;
  max-width: 540px;
  padding: 16px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
}

@media (min-width: 540px) {
  .hero-metrics {
    grid-template-columns: repeat(4, 1fr);
    row-gap: 0;
  }
}

.metric-item {
  padding: 2px 16px 2px 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

@media (min-width: 540px) {
  .metric-item {
    padding: 2px 16px;
    border-right: 1px solid var(--border-hairline);
  }

  .metric-item:first-child {
    padding-left: 0;
  }

  .metric-item:last-child {
    border-right: none;
    padding-right: 0;
  }
}

.metric-num {
  font-size: 20px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.2;
}

.metric-highlight .metric-num {
  color: var(--accent-amber);
}

.metric-lbl {
  font-size: 11px;
  color: var(--text-muted);
}

/* Portrait Showcase */
.hero-visual {
  display: flex;
  justify-content: center;
}

@media (min-width: 960px) {
  .hero-visual {
    justify-content: flex-end;
  }
}

.portrait-stage {
  position: relative;
  width: 100%;
  max-width: 390px;
  padding: 14px;
}

.portrait-ring {
  position: absolute;
  inset: -6px;
  border-radius: 26px;
  background: conic-gradient(
    from 160deg,
    var(--accent),
    var(--accent-cyan),
    transparent 35%,
    var(--accent-amber),
    transparent 75%,
    var(--accent-emerald),
    var(--accent)
  );
  opacity: 0.45;
  filter: blur(18px);
  animation: ring-breathe 8s ease-in-out infinite alternate;
  pointer-events: none;
}

@keyframes ring-breathe {
  0% { opacity: 0.35; transform: scale(0.98); }
  100% { opacity: 0.58; transform: scale(1.02); }
}

.portrait-card {
  position: relative;
  z-index: 1;
  background-color: var(--bg-card);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-float), var(--surface-highlight);
}

.portrait-frame {
  position: relative;
  aspect-ratio: 4 / 4.2;
  overflow: hidden;
  background-color: var(--bg-raised);
}

.portrait-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  display: block;
}

.portrait-vignette {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 58%, rgba(7, 10, 18, 0.72) 100%);
  pointer-events: none;
}

.portrait-corner-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 5px 10px;
  font-size: 11px;
  color: #f1f5f9;
  background-color: rgba(7, 10, 18, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  backdrop-filter: blur(8px);
}

.portrait-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
}

.caption-name {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.caption-sub {
  font-size: 12px;
  color: var(--text-muted);
}

.caption-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: var(--accent-emerald);
  box-shadow: 0 0 12px var(--glow-emerald);
  flex-shrink: 0;
}

/* Floating Achievement Badges */
.floating-badge {
  position: relative;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  margin-right: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  border: 1px solid var(--border-strong);
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-float);
}

.tone-amber {
  color: var(--accent-amber);
  border-color: color-mix(in srgb, var(--accent-amber) 38%, transparent);
}

.tone-teal {
  color: var(--accent-subtle-text);
  border-color: color-mix(in srgb, var(--accent) 38%, transparent);
}

.tone-emerald {
  color: var(--accent-emerald);
  border-color: color-mix(in srgb, var(--accent-emerald) 38%, transparent);
}

@media (min-width: 960px) {
  .floating-badge {
    position: absolute;
    margin: 0;
    animation: float-badge 5.5s ease-in-out infinite alternate;
  }

  .float-top-right {
    top: -12px;
    right: -18px;
    animation-delay: 0s;
  }

  .float-mid-left {
    top: 46%;
    left: -34px;
    animation-delay: -1.8s;
  }

  .float-bottom-right {
    bottom: 66px;
    right: -22px;
    animation-delay: -3.2s;
  }
}

@keyframes float-badge {
  0% { transform: translateY(0px); }
  100% { transform: translateY(-9px); }
}

@media (prefers-reduced-motion: reduce) {
  .status-dot::after,
  .role-caret,
  .portrait-ring,
  .floating-badge {
    animation: none;
  }
}
</style>
