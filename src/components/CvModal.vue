<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { FileText, Download, Check, X } from 'lucide-vue-next'
import CvSheet from './CvSheet.vue'
import {
  profileData,
  educationData,
  experiencesData,
  certificationsData,
  skillsData,
  languagesData
} from '../data/portfolioData.js'
import { downloadCvPdf } from '../utils/cvPdfGenerator.js'
import { useSound } from '../composables/useSound.js'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const { playClick } = useSound()

const dialogRef = ref(null)
const isGenerating = ref(false)
const downloaded = ref(false)
const downloadError = ref('')
let downloadedTimer = null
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
  downloadError.value = ''
  emit('close')
}

const handleDownloadPdf = async () => {
  if (isGenerating.value) return
  playClick()
  downloadError.value = ''
  isGenerating.value = true
  try {
    await downloadCvPdf({
      profileData,
      educationData,
      experiencesData,
      certificationsData,
      skillsData,
      languagesData
    })
    downloaded.value = true
    if (downloadedTimer !== null) clearTimeout(downloadedTimer)
    downloadedTimer = setTimeout(() => {
      downloaded.value = false
      downloadedTimer = null
    }, 2200)
  } catch {
    downloadError.value = 'Gagal membuat file PDF. Silakan coba lagi.'
  } finally {
    isGenerating.value = false
  }
}

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      downloadError.value = ''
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
  if (downloadedTimer !== null) clearTimeout(downloadedTimer)
  if (dialogRef.value) {
    dialogRef.value.removeEventListener('pointerdown', onPointerDown)
    dialogRef.value.removeEventListener('pointerup', onPointerUp)
  }
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="cv-dialog"
    closedby="any"
    aria-labelledby="cv-modal-title"
    @cancel="handleCancel"
    @close="handleClose"
  >
    <template v-if="props.isOpen">
      <div class="cv-modal-header">
        <div class="cv-modal-title-group">
          <FileText :size="16" :stroke-width="1.6" class="cv-modal-icon" aria-hidden="true" />
          <h2 id="cv-modal-title" class="cv-modal-title">Pratinjau CV</h2>
          <span class="cv-modal-badge mono">A4 · ATS</span>
        </div>

        <div class="cv-modal-actions">
          <button
            type="button"
            class="btn btn-primary btn-sm cv-action-btn"
            :disabled="isGenerating"
            @click="handleDownloadPdf"
          >
            <span v-if="isGenerating" class="cv-spinner" aria-hidden="true"></span>
            <Check v-else-if="downloaded" :size="15" :stroke-width="1.8" aria-hidden="true" />
            <Download v-else :size="15" :stroke-width="1.7" aria-hidden="true" />
            <span>{{ isGenerating ? 'Membuat PDF...' : downloaded ? 'Terunduh' : 'Unduh PDF' }}</span>
          </button>

          <div class="cv-modal-close-group">
            <kbd class="kbd modal-kbd" aria-hidden="true">Esc</kbd>
            <button
              type="button"
              class="cv-modal-close-btn"
              aria-label="Tutup pratinjau CV"
              autofocus
              @click="closeTopLayer"
            >
              <X :size="18" :stroke-width="1.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div class="cv-modal-body">
        <p v-if="downloadError" class="cv-error-banner" role="alert">
          {{ downloadError }}
        </p>

        <div class="cv-paper-frame">
          <CvSheet />
        </div>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.cv-modal-header {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
  flex-shrink: 0;
}

@media (min-width: 768px) {
  .cv-modal-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
  }
}

.cv-modal-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.cv-modal-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.cv-modal-title {
  font-size: 16.5px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  white-space: nowrap;
}

.cv-modal-badge {
  font-size: 11px;
  color: var(--accent-subtle-text);
  background-color: var(--accent-subtle);
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  white-space: nowrap;
}

.cv-modal-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.cv-action-btn {
  min-height: 36px;
  padding: 0 12px;
  font-size: 12.5px;
}

.cv-spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--accent-contrast) 35%, transparent);
  border-top-color: var(--accent-contrast);
  animation: cvSpin 0.7s linear infinite;
}

@keyframes cvSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.cv-modal-close-group {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.modal-kbd {
  display: none;
}

@media (min-width: 768px) and (pointer: fine) {
  .modal-kbd {
    display: inline-flex;
  }
}

.cv-modal-close-btn {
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
  .cv-modal-close-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.cv-modal-body {
  display: block;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 16px 12px calc(24px + env(safe-area-inset-bottom, 0px));
  background-color: #272b34;
}

@media (min-width: 768px) {
  .cv-modal-body {
    padding: 24px 28px 32px;
  }
}

.cv-error-banner {
  width: 100%;
  max-width: 794px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(248, 113, 113, 0.45);
  background-color: rgba(127, 29, 29, 0.85);
  color: #fee2e2;
  font-size: 12.5px;
  margin: 0 auto 12px;
}

.cv-paper-frame {
  width: 100%;
  max-width: 794px;
  margin: 0 auto;
  border-radius: 2px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.4);
  background-color: #ffffff;
}
</style>
