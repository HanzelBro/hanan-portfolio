<script setup>
import { ref, reactive } from 'vue'
import { useClipboard } from '@vueuse/core'
import { ArrowUpRight, Mail, Copy, Check, Code2 } from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'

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
</script>

<template>
  <section id="kontak" class="section contact-section">
    <div class="container">
      <div class="section-header" data-reveal>
        <span class="section-index">05</span>
        <h2 class="section-title">Hubungi & Kolaborasi</h2>
        <p class="section-subtitle">
          Untuk diskusi teknis, rekrutmen tim, atau tawaran proyek, kirim pesan melalui formulir atau kanal resmi berikut
        </p>
      </div>

      <div class="contact-grid" data-reveal>
        <div class="contact-info-card">
          <h3 class="info-card-title">Kanal komunikasi</h3>
          <p class="info-card-desc">
            Respon tercepat biasanya melalui LinkedIn atau email langsung.
          </p>

          <div class="info-channels">
            <a
              :href="profileData.linkedin"
              target="_blank"
              rel="noopener noreferrer"
              class="channel-box"
              aria-label="Profil LinkedIn resmi Hanan Alghazali (buka di tab baru)"
            >
              <div class="channel-icon-box" aria-hidden="true">
                <ArrowUpRight :size="18" :stroke-width="1.5" />
              </div>
              <div class="channel-texts">
                <span class="channel-label">LinkedIn</span>
                <span class="channel-val">{{ profileData.linkedinDisplay }}</span>
              </div>
            </a>

            <a
              :href="profileData.github"
              target="_blank"
              rel="noopener noreferrer"
              class="channel-box"
              aria-label="Profil GitHub HanzelBro (buka di tab baru)"
            >
              <div class="channel-icon-box" aria-hidden="true">
                <Code2 :size="18" :stroke-width="1.5" />
              </div>
              <div class="channel-texts">
                <span class="channel-label">GitHub</span>
                <span class="channel-val">{{ profileData.githubDisplay }}</span>
              </div>
            </a>

            <div class="channel-box">
              <div class="channel-icon-box" aria-hidden="true">
                <Mail :size="18" :stroke-width="1.5" />
              </div>
              <div class="channel-texts">
                <span class="channel-label">Email</span>
                <span class="channel-val mono">{{ profileData.email }}</span>
              </div>
              <button
                type="button"
                class="btn-copy-mini"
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

        <div class="contact-form-card">
          <div v-if="formStatus === 'success'" class="form-feedback-card">
            <div class="feedback-icon" aria-hidden="true">
              <Check :size="20" :stroke-width="1.5" />
            </div>
            <div class="feedback-text-group">
              <h4 class="feedback-title">Draft email siap dikirim</h4>
              <p class="feedback-desc">
                Aplikasi email bawaan perangkat seharusnya terbuka dengan isi pesan terisi. Jika belum, buka ulang lewat tombol di bawah.
              </p>
            </div>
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
                class="btn btn-secondary btn-sm"
                @click="resetStatus"
              >
                Tulis pesan lain
              </button>
            </div>
          </div>

          <form v-else @submit.prevent="handleSubmit" novalidate class="contact-form">
            <div class="form-group">
              <label for="contact-name" class="form-label">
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
              />
              <span v-if="errors.name" class="error-msg" role="alert">{{ errors.name }}</span>
            </div>

            <div class="form-group">
              <label for="contact-email" class="form-label">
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
              />
              <span v-if="errors.email" class="error-msg" role="alert">{{ errors.email }}</span>
            </div>

            <div class="form-group">
              <label for="contact-subject" class="form-label">
                Subjek keperluan <span class="required-star" aria-hidden="true">*</span>
              </label>
              <select
                id="contact-subject"
                v-model="form.subject"
                class="form-input"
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
                <label for="contact-message" class="form-label">
                  Isi pesan <span class="required-star" aria-hidden="true">*</span>
                </label>
                <span class="char-counter mono">{{ form.message.length }} karakter</span>
              </div>
              <textarea
                id="contact-message"
                v-model="form.message"
                rows="4"
                class="form-textarea"
                :class="{ 'has-error': errors.message }"
                placeholder="Tulis pesan singkat"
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
  </section>
</template>

<style scoped>
.contact-section {
  background-color: var(--bg-section-tint);
}

.contact-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

@media (min-width: 860px) {
  .contact-grid {
    grid-template-columns: 0.9fr 1.1fr;
    gap: 40px;
  }
}

.contact-info-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-card-title {
  font-size: 18px;
  font-weight: 500;
}

.info-card-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.info-channels {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.channel-box {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  color: var(--text-primary);
  box-shadow: var(--shadow-sm), var(--surface-highlight);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.channel-box:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.channel-icon-box {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background-color: var(--bg-raised);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.channel-texts {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-grow: 1;
  min-width: 0;
}

.channel-label {
  font-size: 12px;
  color: var(--text-muted);
}

.channel-val {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  word-break: break-all;
}

.btn-copy-mini {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  min-height: 36px;
  padding: 0 12px;
  background-color: var(--bg-raised);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  flex-shrink: 0;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.btn-copy-mini:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.contact-form-card {
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-xl);
  padding: 24px;
  box-shadow: var(--shadow-sm), var(--surface-highlight);
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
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
  font-size: 12px;
  color: var(--text-muted);
}

.form-input,
.form-textarea {
  width: 100%;
  font-family: inherit;
  font-size: 14px;
  padding: 10px 12px;
  min-height: 44px;
  background-color: var(--bg-body);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.form-textarea {
  resize: vertical;
  min-height: 112px;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--border-focus);
}

.form-input.has-error,
.form-textarea.has-error {
  border-color: var(--error);
}

.error-msg {
  font-size: 12px;
  color: var(--error);
}

.submit-btn {
  width: 100%;
  margin-top: 4px;
}

/* Success Card */
.form-feedback-card {
  padding: 32px 16px;
  border-radius: var(--radius-lg);
  background-color: var(--success-bg);
  border: 1px solid var(--success);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 16px;
}

.feedback-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background-color: var(--success);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.feedback-title {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.feedback-desc {
  font-size: 14px;
  color: var(--text-secondary);
  max-width: 400px;
}

.feedback-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
</style>
