<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { X, Check, Code2, ArrowUpRight, FlaskConical } from 'lucide-vue-next'

const props = defineProps({
  project: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'open-lab'])

const dialogRef = ref(null)
const displayedProject = ref(null)

let supportsDisplayTransition

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false
  }
  const probe = document.createElement('div')
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay())
}

async function closeTopLayer() {
  const el = dialogRef.value
  if (!el || !el.open) return

  if (!supportsTopLayerExit()) {
    el.setAttribute('data-closing', '')
    const animations = el.getAnimations({ subtree: true })
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 500))
      ])
    }
    if (!el.hasAttribute('data-closing')) return
    el.removeAttribute('data-closing')
  }

  el.close()
}

const handleCancel = (event) => {
  event.preventDefault()
  closeTopLayer()
}

const handleClose = () => {
  displayedProject.value = null
  emit('close')
}

watch(
  () => props.project,
  async (val) => {
    if (val) {
      displayedProject.value = val
      await nextTick()
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.removeAttribute('data-closing')
        dialogRef.value.showModal()
      }
    } else if (dialogRef.value?.open) {
      closeTopLayer()
    }
  }
)

// Fallback light dismiss for browsers without HTMLDialogElement.prototype.closedBy (e.g. Safari)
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
    closeTopLayer()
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
    class="project-dialog"
    closedby="any"
    :aria-labelledby="displayedProject ? 'modal-title-' + displayedProject.id : undefined"
    @cancel="handleCancel"
    @close="handleClose"
  >
    <template v-if="displayedProject">
      <div class="modal-header">
        <div class="modal-header-info">
          <div class="modal-badges">
            <span class="badge badge-accent">{{ displayedProject.categoryLabel }}</span>
            <span v-if="displayedProject.status" class="badge badge-status mono">
              {{ displayedProject.status }}
            </span>
          </div>
          <h1 :id="'modal-title-' + displayedProject.id" class="modal-title">
            {{ displayedProject.title }}
          </h1>
        </div>
        <div class="modal-close-group">
          <kbd class="kbd modal-kbd" aria-hidden="true">Esc</kbd>
          <button
            type="button"
            class="modal-close-btn"
            aria-label="Tutup detail proyek"
            autofocus
            @click="closeTopLayer"
          >
            <X :size="18" :stroke-width="1.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="modal-body">
        <div v-if="displayedProject.image" class="modal-banner">
          <img
            :src="displayedProject.image"
            :alt="displayedProject.imageAlt || displayedProject.title"
            class="modal-banner-img"
          />
        </div>

        <div class="modal-field">
          <h2 class="field-title">Latar belakang & solusi</h2>
          <p class="field-desc">{{ displayedProject.problemSolved }}</p>
        </div>

        <div class="modal-field">
          <h2 class="field-title">Poin utama</h2>
          <ul class="features-list">
            <li v-for="(feat, idx) in displayedProject.features" :key="idx" class="feature-item">
              <Check class="check-icon" :size="15" :stroke-width="1.5" aria-hidden="true" />
              <span>{{ feat }}</span>
            </li>
          </ul>
        </div>

        <div class="modal-field">
          <h2 class="field-title">Teknologi & bidang</h2>
          <div class="tech-chip-group">
            <span v-for="tech in displayedProject.techStack" :key="tech" class="tech-chip">
              {{ tech }}
            </span>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button
          v-if="displayedProject.id === 2"
          type="button"
          class="btn btn-outline btn-sm"
          @click="emit('open-lab', 'spirutwin')"
        >
          <FlaskConical :size="15" :stroke-width="1.6" aria-hidden="true" />
          <span>Coba Simulasi</span>
        </button>
        <button
          v-else-if="displayedProject.id === 3"
          type="button"
          class="btn btn-outline btn-sm"
          @click="emit('open-lab', 'saferail')"
        >
          <FlaskConical :size="15" :stroke-width="1.6" aria-hidden="true" />
          <span>Coba Simulasi</span>
        </button>
        <a
          v-if="displayedProject.githubUrl"
          :href="displayedProject.githubUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-secondary btn-sm"
          :aria-label="'Buka kode sumber ' + displayedProject.title + ' di GitHub (buka di tab baru)'"
        >
          <Code2 :size="16" :stroke-width="1.5" aria-hidden="true" />
          <span>Repositori GitHub</span>
        </a>
        <a
          v-if="displayedProject.demoUrl"
          :href="displayedProject.demoUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-primary btn-sm"
          :aria-label="(displayedProject.demoLabel || 'Buka live demo ' + displayedProject.title) + ' (buka di tab baru)'"
        >
          <span>{{ displayedProject.demoLabel || 'Buka Demo' }}</span>
          <ArrowUpRight :size="15" :stroke-width="1.5" aria-hidden="true" />
        </a>
        <a
          v-if="displayedProject.referenceUrl"
          :href="displayedProject.referenceUrl"
          target="_blank"
          rel="noopener noreferrer"
          :class="['btn', displayedProject.demoUrl ? 'btn-secondary' : 'btn-primary', 'btn-sm']"
          :aria-label="(displayedProject.referenceLabel || 'Lihat referensi ' + displayedProject.title) + ' (buka di tab baru)'"
        >
          <span>{{ displayedProject.referenceLabel || 'Lihat Referensi' }}</span>
          <ArrowUpRight :size="15" :stroke-width="1.5" aria-hidden="true" />
        </a>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-hairline);
  gap: 16px;
}

.modal-header-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.modal-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.badge-status {
  background-color: var(--success-bg);
  color: var(--success);
}

.modal-title {
  font-size: 20px;
  font-weight: 500;
  line-height: 1.25;
}

.modal-close-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.modal-kbd {
  display: none;
}

@media (min-width: 768px) and (pointer: fine) {
  .modal-kbd {
    display: inline-flex;
  }
}

.modal-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .modal-close-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.modal-body {
  padding: 20px 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.modal-banner {
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-hairline);
  aspect-ratio: 16 / 9;
  background-color: var(--bg-raised);
}

.modal-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.modal-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.field-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.features-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.55;
}

.check-icon {
  color: var(--accent);
  margin-top: 3px;
  flex-shrink: 0;
}

.tech-chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tech-chip {
  font-size: 12px;
  padding: 4px 8px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}

.modal-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 24px;
  border-top: 1px solid var(--border-hairline);
  background-color: var(--bg-body);
}
</style>
