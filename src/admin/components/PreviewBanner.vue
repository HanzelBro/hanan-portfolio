<script setup>
import { ArrowLeft, Eye, X } from 'lucide-vue-next'

const emit = defineEmits(['back-to-editor', 'exit-preview'])
</script>

<template>
  <div class="preview-banner" role="region" aria-label="Status mode pratinjau draft">
    <div class="preview-banner-inner">
      <div class="preview-banner-label">
        <Eye :size="15" :stroke-width="1.75" aria-hidden="true" />
        <span>Mode Pratinjau Draft (belum disimpan)</span>
      </div>
      <div class="preview-banner-actions">
        <button type="button" class="preview-btn preview-btn-primary" @click="emit('back-to-editor')">
          <ArrowLeft :size="14" :stroke-width="1.75" aria-hidden="true" />
          <span>Kembali ke Editor</span>
        </button>
        <button type="button" class="preview-btn preview-btn-ghost" @click="emit('exit-preview')">
          <X :size="14" :stroke-width="1.75" aria-hidden="true" />
          <span>Keluar Pratinjau</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.preview-banner {
  position: fixed;
  left: 50%;
  bottom: max(16px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 950;
  width: min(calc(100% - 24px), 680px);
  border: 1px solid var(--accent);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-float);
  backdrop-filter: blur(12px);
}

.preview-banner-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 10px 14px;
}

.preview-banner-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent-subtle-text);
}

.preview-banner-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.preview-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 500;
  border: 1px solid transparent;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}

.preview-btn-primary {
  background: var(--accent);
  color: var(--accent-contrast);
}

.preview-btn-ghost {
  background: var(--bg-raised);
  color: var(--text-primary);
  border-color: var(--border-strong);
}

@media (hover: hover) and (pointer: fine) {
  .preview-btn-primary:hover {
    background: var(--accent-hover);
  }
  .preview-btn-ghost:hover {
    border-color: var(--accent);
  }
}

@media (max-width: 767px) {
  .preview-banner {
    bottom: calc(74px + env(safe-area-inset-bottom));
  }
}
</style>
