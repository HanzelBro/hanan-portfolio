<script setup>
import { ref, reactive, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useClipboard } from '@vueuse/core'
import { ArrowUpRight, Copy, Check, X } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const dialogRef = ref(null)

const form = reactive({
  name: '',
  email: '',
  subject: '',
  message: ''
})

const errors = reactive({
  name: '',
  email: '',
  subject: '',
  message: ''
})

const formStatus = ref('idle') // 'idle' | 'success'
const lastMailtoUrl = ref('')

const { copy, copied } = useClipboard({
  source: () => profileData.email,
  copiedDuring: 2000
})

const subjectLabels = {
  rekrutmen: 'Peluang Pekerjaan / Rekrutmen',
  proyek: 'Konsultasi / Proyek Web Freelance',
  diskusi: 'Diskusi Teknis & Kolaborasi',
  lainnya: 'Keperluan Lainnya'
}

const validateForm = () => {
  let isValid = true
  errors.name = ''
  errors.email = ''
  errors.subject = ''
  errors.message = ''

  if (!form.name.trim()) {
    errors.name = 'Nama lengkap wajib diisi'
    isValid = false
  } else if (form.name.trim().length < 2) {
    errors.name = 'Nama minimal 2 karakter'
    isValid = false
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!form.email.trim()) {
    errors.email = 'Alamat email wajib diisi'
    isValid = false
  } else if (!emailRegex.test(form.email.trim())) {
    errors.email = 'Format alamat email tidak valid'
    isValid = false
  }

  if (!form.subject.trim()) {
    errors.subject = 'Subjek pesan wajib dipilih'
    isValid = false
  }

  if (!form.message.trim()) {
    errors.message = 'Pesan wajib diisi'
    isValid = false
  } else if (form.message.trim().length < 10) {
    errors.message = 'Pesan minimal 10 karakter'
    isValid = false
  }

  return isValid
}

const handleSubmit = () => {
  if (!validateForm()) return

  const subjectText = subjectLabels[form.subject] || form.subject
  const fullSubject = `[Portofolio] ${subjectText} - ${form.name.trim()}`
  const bodyLines = [
    'Halo Hanan,',
    '',
    form.message.trim(),
    '',
    '---',
    `Nama: ${form.name.trim()}`,
    `Email balasan: ${form.email.trim()}`
  ].join('\n')

  const mailtoUrl = `mailto:${profileData.email}?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(bodyLines)}`
  lastMailtoUrl.value = mailtoUrl
  window.location.href = mailtoUrl

  formStatus.value = 'success'
  form.name = ''
  form.email = ''
  form.subject = ''
  form.message = ''
}

const resetStatus = () => {
  formStatus.value = 'idle'
}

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
  emit('close')
}

watch(
  () => props.isOpen,
  async (val) => {
    await nextTick()
    const el = dialogRef.value
    if (!el) return
    if (val && !el.open) {
      el.removeAttribute('data-closing')
      el.showModal()
    } else if (!val && el.open) {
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
  if (props.isOpen && dialogRef.value && !dialogRef.value.open) {
    dialogRef.value.showModal()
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
    class="contact-dialog"
    closedby="any"
    aria-labelledby="contact-dialog-title"
    @cancel="handleCancel"
    @close="handleClose"
  >
    <div class="sheet-handle-wrap" aria-hidden="true">
      <span class="sheet-handle"></span>
    </div>

    <div class="contact-dialog-header">
      <div class="header-texts">
        <h2 id="contact-dialog-title" class="dialog-title">Hubungi & Kolaborasi</h2>
        <p class="dialog-subtitle">
          Respon tercepat biasanya melalui LinkedIn atau email langsung.
        </p>
      </div>
      <div class="header-close-group">
        <kbd class="kbd modal-kbd" aria-hidden="true">Esc</kbd>
        <button
          type="button"
          class="dialog-close-btn"
          aria-label="Tutup dialog kontak"
          autofocus
          @click="closeTopLayer"
        >
          <X :size="18" :stroke-width="1.5" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div class="contact-dialog-body">
      <div class="contact-layout">
        <div class="contact-channels-col">
          <div class="editorial-channels">
            <a
              :href="profileData.linkedin"
              target="_blank"
              rel="noopener noreferrer"
              class="editorial-channel"
              aria-label="Profil LinkedIn resmi Hanan Alghazali (buka di tab baru)"
            >
              <div class="channel-texts">
                <span class="channel-label mono">LinkedIn</span>
                <span class="channel-val">{{ profileData.linkedinDisplay }}</span>
              </div>
              <ArrowUpRight class="channel-arrow" :size="18" :stroke-width="1.5" aria-hidden="true" />
            </a>

            <a
              :href="profileData.github"
              target="_blank"
              rel="noopener noreferrer"
              class="editorial-channel"
              aria-label="Profil GitHub HanzelBro (buka di tab baru)"
            >
              <div class="channel-texts">
                <span class="channel-label mono">GitHub</span>
                <span class="channel-val">{{ profileData.githubDisplay }}</span>
              </div>
              <ArrowUpRight class="channel-arrow" :size="18" :stroke-width="1.5" aria-hidden="true" />
            </a>

            <div class="editorial-channel editorial-channel-email">
              <div class="channel-texts">
                <span class="channel-label mono">Email</span>
                <span class="channel-val mono">{{ profileData.email }}</span>
              </div>
              <button
                type="button"
                class="btn-copy-inline"
                :aria-label="copied ? 'Email tersalin' : 'Salin alamat email'"
                @click="copy()"
              >
                <Check v-if="copied" :size="14" :stroke-width="1.5" aria-hidden="true" />
                <Copy v-else :size="14" :stroke-width="1.5" aria-hidden="true" />
                <span>{{ copied ? 'Tersalin' : 'Salin' }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="contact-form-col">
          <div v-if="formStatus === 'success'" class="form-feedback" role="status">
            <h3 class="feedback-title">Draft email siap dikirim</h3>
            <p class="feedback-desc">
              Aplikasi email bawaan perangkat seharusnya terbuka dengan isi pesan terisi. Jika belum, buka ulang lewat tombol di bawah.
            </p>
            <div class="feedback-actions">
              <a
                v-if="lastMailtoUrl"
                :href="lastMailtoUrl"
                class="btn btn-primary btn-sm"
              >
                Buka aplikasi email
              </a>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                @click="resetStatus"
              >
                Tulis pesan lain
              </button>
            </div>
          </div>

          <form v-else @submit.prevent="handleSubmit" novalidate class="contact-form">
            <div class="form-row-two">
              <div class="form-group">
                <label for="contact-name" class="form-label mono">
                  Nama lengkap <span class="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-name"
                  v-model="form.name"
                  type="text"
                  class="form-input"
                  :class="{ 'has-error': errors.name }"
                  placeholder="Nama lengkap"
                  autocomplete="name"
                  enterkeyhint="next"
                />
                <span v-if="errors.name" class="error-msg" role="alert">{{ errors.name }}</span>
              </div>

              <div class="form-group">
                <label for="contact-email" class="form-label mono">
                  Alamat email <span class="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="contact-email"
                  v-model="form.email"
                  type="email"
                  class="form-input"
                  :class="{ 'has-error': errors.email }"
                  placeholder="nama@domain.com"
                  autocomplete="email"
                  enterkeyhint="next"
                />
                <span v-if="errors.email" class="error-msg" role="alert">{{ errors.email }}</span>
              </div>
            </div>

            <div class="form-group">
              <label for="contact-subject" class="form-label mono">
                Subjek keperluan <span class="required-star" aria-hidden="true">*</span>
              </label>
              <select
                id="contact-subject"
                v-model="form.subject"
                class="form-input form-select"
                :class="{ 'has-error': errors.subject }"
              >
                <option value="" disabled>Pilih subjek</option>
                <option value="rekrutmen">Peluang Pekerjaan / Rekrutmen</option>
                <option value="proyek">Konsultasi / Proyek Web Freelance</option>
                <option value="diskusi">Diskusi Teknis & Kolaborasi</option>
                <option value="lainnya">Keperluan Lainnya</option>
              </select>
              <span v-if="errors.subject" class="error-msg" role="alert">{{ errors.subject }}</span>
            </div>

            <div class="form-group">
              <div class="label-with-counter">
                <label for="contact-message" class="form-label mono">
                  Isi pesan <span class="required-star" aria-hidden="true">*</span>
                </label>
                <span class="char-counter mono">{{ form.message.length }} karakter</span>
              </div>
              <textarea
                id="contact-message"
                v-model="form.message"
                rows="3"
                class="form-textarea"
                :class="{ 'has-error': errors.message }"
                placeholder="Tulis pesan singkat"
                enterkeyhint="send"
              ></textarea>
              <span v-if="errors.message" class="error-msg" role="alert">{{ errors.message }}</span>
            </div>

            <button type="submit" class="btn btn-primary submit-btn">
              Buka draft email
            </button>
          </form>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.sheet-handle-wrap {
  display: flex;
  justify-content: center;
  padding: 10px 0 2px;
  flex-shrink: 0;
}

.sheet-handle {
  width: 38px;
  height: 4px;
  border-radius: 999px;
  background-color: var(--border-strong);
}

@media (min-width: 768px) {
  .sheet-handle-wrap {
    display: none;
  }
}

.contact-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px 16px;
  border-bottom: 1px solid var(--border-hairline);
  flex-shrink: 0;
}

@media (min-width: 768px) {
  .contact-dialog-header {
    padding: 20px 24px;
  }
}

.header-texts {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dialog-title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
}

.dialog-subtitle {
  font-size: 13px;
  color: var(--text-secondary);
}

.header-close-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.modal-kbd {
  display: none;
}

@media (min-width: 768px) {
  .modal-kbd {
    display: inline-flex;
  }
}

.dialog-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.dialog-close-btn:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .dialog-close-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.contact-dialog-body {
  padding: 18px 20px calc(24px + env(safe-area-inset-bottom, 0px));
  overflow-y: auto;
  overscroll-behavior: contain;
}

@media (min-width: 768px) {
  .contact-dialog-body {
    padding: 24px;
  }
}

.contact-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;
}

@media (min-width: 768px) {
  .contact-layout {
    grid-template-columns: 0.88fr 1.12fr;
    gap: 36px;
    align-items: start;
  }
}

.editorial-channels {
  border-top: 1px solid var(--border-hairline);
}

.editorial-channel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid var(--border-hairline);
  color: var(--text-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.channel-texts {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.channel-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.channel-val {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  overflow-wrap: anywhere;
  transition: color var(--dur-fast) var(--ease-out);
}

.channel-arrow {
  color: var(--text-muted);
  flex-shrink: 0;
  transition:
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  a.editorial-channel:hover {
    border-bottom-color: var(--accent);
  }

  a.editorial-channel:hover .channel-val {
    color: var(--accent-subtle-text);
  }

  a.editorial-channel:hover .channel-arrow {
    color: var(--accent);
    transform: translate(3px, -3px);
  }
}

.btn-copy-inline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  min-height: 36px;
  padding: 0 12px;
  background-color: transparent;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  flex-shrink: 0;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.btn-copy-inline:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .btn-copy-inline:hover {
    border-color: var(--accent);
    color: var(--accent-subtle-text);
  }
}

/* Minimalist Open Underline Form */
.contact-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-row-two {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
}

@media (min-width: 520px) {
  .form-row-two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}

.required-star {
  color: var(--error);
}

.label-with-counter {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.char-counter {
  font-size: 11px;
  color: var(--text-muted);
}

.form-input,
.form-textarea {
  width: 100%;
  font-family: inherit;
  font-size: 15px;
  padding: 9px 2px;
  min-height: 44px;
  background-color: transparent;
  border: none;
  border-bottom: 1px solid var(--border-strong);
  border-radius: 0;
  color: var(--text-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.form-input::placeholder,
.form-textarea::placeholder {
  color: var(--text-muted);
}

.form-select option {
  background-color: var(--bg-surface);
  color: var(--text-primary);
}

.form-textarea {
  resize: vertical;
  min-height: 92px;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-bottom-color: var(--accent);
}

.form-input.has-error,
.form-textarea.has-error {
  border-bottom-color: var(--error);
}

.error-msg {
  font-size: 12px;
  color: var(--error);
  margin-top: 2px;
}

.submit-btn {
  width: 100%;
  margin-top: 4px;
}

@media (min-width: 520px) {
  .submit-btn {
    width: fit-content;
    min-width: 180px;
  }
}

.form-feedback {
  padding: 8px 0 8px 18px;
  border-left: 3px solid var(--success);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feedback-title {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
  color: var(--text-primary);
}

.feedback-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.feedback-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

@media (prefers-reduced-motion: reduce) {
  a.editorial-channel:hover .channel-arrow {
    transform: none;
  }
}
</style>
