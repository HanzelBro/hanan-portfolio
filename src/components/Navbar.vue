<script setup>
import { ref } from 'vue'
import { onKeyStroke } from '@vueuse/core'
import { Sun, Moon, Menu, X, Search } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'

const props = defineProps({
  currentTheme: {
    type: String,
    required: true
  },
  activeSection: {
    type: String,
    default: 'tentang'
  }
})

const emit = defineEmits(['toggle-theme', 'open-palette'])

const isMobileMenuOpen = ref(false)

const navLinks = [
  { id: 'tentang', href: '#tentang', label: 'Tentang' },
  { id: 'pengalaman', href: '#pengalaman', label: 'Pengalaman' },
  { id: 'proyek', href: '#proyek', label: 'Proyek' },
  { id: 'pendidikan', href: '#pendidikan', label: 'Pendidikan' },
  { id: 'keahlian', href: '#keahlian', label: 'Keahlian' },
  { id: 'kontak', href: '#kontak', label: 'Kontak' }
]

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}

onKeyStroke('Escape', () => {
  if (isMobileMenuOpen.value) {
    closeMobileMenu()
  }
})
</script>

<template>
  <header class="navbar-header">
    <div class="container navbar-container">
      <a href="#tentang" class="brand-link" aria-label="Beranda Hanan Alghazali">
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
          <li v-for="link in navLinks" :key="link.href">
            <a
              :href="link.href"
              :class="['nav-link', { active: props.activeSection === link.id }]"
              :aria-current="props.activeSection === link.id ? 'true' : undefined"
            >
              {{ link.label }}
            </a>
          </li>
        </ul>
      </nav>

      <div class="navbar-actions">
        <button
          type="button"
          class="palette-trigger"
          aria-label="Buka command palette pencarian cepat (Ctrl+K)"
          @click="emit('open-palette')"
        >
          <Search :size="15" :stroke-width="1.5" aria-hidden="true" />
          <span class="palette-label">Cari</span>
          <kbd class="kbd palette-kbd" aria-hidden="true">Ctrl K</kbd>
        </button>

        <button
          type="button"
          class="icon-btn"
          :aria-label="props.currentTheme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'"
          :title="props.currentTheme === 'dark' ? 'Mode terang' : 'Mode gelap'"
          @click="emit('toggle-theme')"
        >
          <Sun v-if="props.currentTheme === 'dark'" :size="18" :stroke-width="1.5" aria-hidden="true" />
          <Moon v-else :size="18" :stroke-width="1.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="icon-btn mobile-menu-btn"
          aria-label="Menu navigasi"
          :aria-expanded="isMobileMenuOpen"
          aria-controls="mobile-navigation"
          @click="toggleMobileMenu"
        >
          <Menu v-if="!isMobileMenuOpen" :size="18" :stroke-width="1.5" aria-hidden="true" />
          <X v-else :size="18" :stroke-width="1.5" aria-hidden="true" />
        </button>
      </div>
    </div>

    <Transition name="drawer">
      <div
        v-if="isMobileMenuOpen"
        id="mobile-navigation"
        class="mobile-nav-panel"
      >
        <div class="container">
          <ul class="mobile-nav-list">
            <li v-for="link in navLinks" :key="'mob-' + link.href">
              <a
                :href="link.href"
                :class="['mobile-nav-link', { active: props.activeSection === link.id }]"
                :aria-current="props.activeSection === link.id ? 'true' : undefined"
                @click="closeMobileMenu"
              >
                {{ link.label }}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.navbar-header {
  position: sticky;
  top: 0;
  z-index: 100;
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

.brand-link:hover {
  color: var(--text-primary);
}

.brand-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  object-position: center top;
  border: 1.5px solid color-mix(in srgb, var(--accent) 65%, transparent);
  box-shadow: 0 0 12px var(--glow-accent);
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
    color var(--dur-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .palette-trigger {
    min-height: 36px;
  }
}

.palette-trigger:hover {
  background-color: var(--bg-raised);
  border-color: var(--accent);
  color: var(--text-primary);
}

.palette-label,
.palette-kbd {
  display: none;
}

@media (min-width: 900px) {
  .palette-label,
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
  gap: 24px;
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

.nav-link:hover {
  color: var(--text-primary);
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

.icon-btn:hover {
  background-color: var(--bg-raised);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.icon-btn:active {
  transform: scale(0.97);
}

.mobile-menu-btn {
  display: inline-flex;
}

@media (min-width: 768px) {
  .mobile-menu-btn {
    display: none;
  }
}

.mobile-nav-panel {
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border-hairline);
  padding: 12px 0 16px;
  box-shadow: var(--shadow-float);
}

.mobile-nav-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mobile-nav-link {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  color: var(--text-secondary);
  font-weight: 400;
  font-size: 15px;
  border-radius: var(--radius-md);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.mobile-nav-link:hover,
.mobile-nav-link.active {
  background-color: var(--bg-raised);
  color: var(--text-primary);
  font-weight: 500;
}

.drawer-enter-active,
.drawer-leave-active {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-from,
  .drawer-leave-to {
    transform: none;
  }
}
</style>
