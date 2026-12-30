<script setup>
import { Home, FolderGit2, Briefcase, Mail } from 'lucide-vue-next'

const props = defineProps({
  currentPage: {
    type: String,
    default: 'beranda'
  },
  isContactOpen: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['navigate', 'open-contact'])
</script>

<template>
  <nav class="mobile-bottom-nav" aria-label="Navigasi bawah mobile">
    <a
      href="#/"
      :class="['dock-item', { active: !props.isContactOpen && props.currentPage === 'beranda' }]"
      :aria-current="!props.isContactOpen && props.currentPage === 'beranda' ? 'page' : undefined"
      @click.prevent="emit('navigate', 'beranda')"
    >
      <Home :size="18" :stroke-width="1.75" aria-hidden="true" />
      <span class="dock-label">Beranda</span>
    </a>

    <a
      href="#/proyek"
      :class="['dock-item', { active: !props.isContactOpen && props.currentPage === 'proyek' }]"
      :aria-current="!props.isContactOpen && props.currentPage === 'proyek' ? 'page' : undefined"
      @click.prevent="emit('navigate', 'proyek')"
    >
      <FolderGit2 :size="18" :stroke-width="1.75" aria-hidden="true" />
      <span class="dock-label">Proyek</span>
    </a>

    <a
      href="#/rekam-jejak"
      :class="['dock-item', { active: !props.isContactOpen && props.currentPage === 'rekam-jejak' }]"
      :aria-current="!props.isContactOpen && props.currentPage === 'rekam-jejak' ? 'page' : undefined"
      @click.prevent="emit('navigate', 'rekam-jejak')"
    >
      <Briefcase :size="18" :stroke-width="1.75" aria-hidden="true" />
      <span class="dock-label">Jejak</span>
    </a>

    <button
      type="button"
      :class="['dock-item', 'dock-btn', { active: props.isContactOpen }]"
      aria-haspopup="dialog"
      @click="emit('open-contact')"
    >
      <Mail :size="18" :stroke-width="1.75" aria-hidden="true" />
      <span class="dock-label">Kontak</span>
    </button>
  </nav>
</template>

<style scoped>
.mobile-bottom-nav {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  z-index: 110;
  width: min(392px, calc(100vw - 24px));
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 6px;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--bg-surface) 84%, transparent);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float), var(--surface-highlight);
}

@media (min-width: 768px) {
  .mobile-bottom-nav {
    display: none;
  }
}

.dock-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 48px;
  padding: 6px 4px;
  border-radius: 999px;
  color: var(--text-muted);
  text-decoration: none;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform 120ms var(--ease-out);
}

.dock-btn {
  background: transparent;
  border: none;
  font-family: inherit;
}

.dock-item.active {
  background-color: var(--accent-subtle);
  color: var(--accent-subtle-text);
}

.dock-item:active {
  transform: scale(0.95);
}

.dock-label {
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}
</style>
