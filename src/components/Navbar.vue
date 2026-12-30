<script setup>
import { Sun, Moon, Search, Volume2, VolumeX } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'
import { PAGES } from '../composables/useRouter.js'
import { useSound } from '../composables/useSound.js'

const props = defineProps({
  currentTheme: {
    type: String,
    required: true
  },
  currentPage: {
    type: String,
    default: 'beranda'
  },
  isContactOpen: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle-theme', 'open-palette', 'navigate', 'open-contact'])

const { soundEnabled, toggleSound } = useSound()

const handleNav = (pageId) => {
  emit('navigate', pageId)
}
</script>

<template>
  <header class="navbar-header">
    <div class="container navbar-container">
      <a
        href="#/"
        class="brand-link"
        aria-label="Beranda Hanan Alghazali"
        @click.prevent="handleNav('beranda')"
      >
        <img
          :src="profileData.avatar"
          :alt="profileData.name"
          class="brand-avatar"
          width="32"
          height="32"
        />
        <span class="brand-name">{{ profileData.name }}</span>
      </a>

      <nav class="desktop-nav" aria-label="Navigasi Utama">
        <ul class="nav-list">
          <li v-for="link in PAGES" :key="link.id">
            <a
              :href="link.hash"
              :class="['nav-link', { active: !props.isContactOpen && props.currentPage === link.id }]"
              :aria-current="!props.isContactOpen && props.currentPage === link.id ? 'page' : undefined"
              @click.prevent="handleNav(link.id)"
            >
              {{ link.label }}
            </a>
          </li>
          <li>
            <button
              type="button"
              :class="['nav-link', 'nav-btn', { active: props.isContactOpen }]"
              aria-haspopup="dialog"
              @click="emit('open-contact')"
            >
              Kontak
            </button>
          </li>
        </ul>
      </nav>

      <div class="navbar-actions">
        <button
          type="button"
          class="palette-trigger"
          aria-label="Buka pencarian cepat"
          @click="emit('open-palette')"
        >
          <Search :size="15" :stroke-width="1.5" aria-hidden="true" />
          <span class="palette-label">Cari</span>
          <kbd class="kbd palette-kbd" aria-hidden="true">Ctrl K</kbd>
        </button>

        <button
          type="button"
          :class="['icon-btn', { 'icon-btn-active': soundEnabled }]"
          :aria-pressed="soundEnabled"
          :aria-label="soundEnabled ? 'Bisukan efek suara UI' : 'Aktifkan efek suara UI'"
          :title="soundEnabled ? 'Suara aktif' : 'Suara nonaktif (opt-in)'"
          @click="toggleSound"
        >
          <Volume2 v-if="soundEnabled" :size="17" :stroke-width="1.5" aria-hidden="true" />
          <VolumeX v-else :size="17" :stroke-width="1.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="icon-btn"
          :aria-label="props.currentTheme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'"
          :title="props.currentTheme === 'dark' ? 'Mode terang' : 'Mode gelap'"
          @click="emit('toggle-theme', $event)"
        >
          <Sun v-if="props.currentTheme === 'dark'" :size="18" :stroke-width="1.5" aria-hidden="true" />
          <Moon v-else :size="18" :stroke-width="1.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.navbar-header {
  position: sticky;
  top: 0;
  z-index: 100;
  padding-top: env(safe-area-inset-top, 0px);
  background-color: var(--bg-glass);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border-hairline);
}

.navbar-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--text-primary);
  font-weight: 500;
  font-size: 15px;
}

@media (hover: hover) and (pointer: fine) {
  .brand-link:hover {
    color: var(--text-primary);
  }
}

.brand-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  object-position: center 18%;
  border: 1px solid var(--border-strong);
  flex-shrink: 0;
}

.palette-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 12px;
  background-color: color-mix(in srgb, var(--bg-raised) 70%, transparent);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 13px;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .palette-trigger {
    min-height: 36px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .palette-trigger:hover {
    background-color: var(--bg-raised);
    border-color: var(--accent);
    color: var(--text-primary);
  }
}

.palette-trigger:active {
  transform: scale(0.97);
}

.palette-label,
.palette-kbd {
  display: none;
}

@media (min-width: 900px) {
  .palette-label {
    display: inline-flex;
  }
}

@media (min-width: 900px) and (pointer: fine) {
  .palette-kbd {
    display: inline-flex;
  }
}

.brand-name {
  white-space: nowrap;
}

.desktop-nav {
  display: none;
}

@media (min-width: 768px) {
  .desktop-nav {
    display: block;
  }
}

.nav-list {
  display: flex;
  list-style: none;
  gap: 28px;
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 64px;
  color: var(--text-secondary);
  font-weight: 400;
  font-size: 14px;
  transition: color var(--dur-fast) var(--ease-out);
}

.nav-btn {
  background: transparent;
  border: none;
  padding: 0;
  font-family: inherit;
}

.nav-link::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: center;
  transition: transform var(--dur-med) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .nav-link:hover {
    color: var(--text-primary);
  }
}

.nav-link.active {
  color: var(--text-primary);
  font-weight: 500;
}

.nav-link.active::after {
  transform: scaleX(1);
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  background-color: transparent;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .icon-btn {
    width: 36px;
    height: 36px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .icon-btn:hover {
    background-color: var(--bg-raised);
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.icon-btn:active {
  transform: scale(0.97);
}

.icon-btn-active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}
</style>
