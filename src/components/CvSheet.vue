<script setup>
import { computed } from 'vue'
import { Phone, Mail, Globe } from 'lucide-vue-next'
import {
  profileData,
  educationData,
  experiencesData,
  certificationsData,
  skillsData,
  languagesData
} from '../data/portfolioData.js'
import { buildCvModel } from '../utils/cvPdfGenerator.js'

const cv = computed(() =>
  buildCvModel({
    profileData,
    educationData,
    experiencesData,
    certificationsData,
    skillsData,
    languagesData
  })
)

const phoneHref = computed(() =>
  cv.value.phone ? `tel:${cv.value.phone.replace(/\s+/g, '')}` : ''
)

const linkedinHref = computed(() => {
  if (cv.value.linkedinUrl) return cv.value.linkedinUrl
  if (!cv.value.linkedinDisplay) return ''
  return `https://${cv.value.linkedinDisplay.replace(/^https?:\/\//i, '')}`
})
</script>

<template>
  <article class="cv-sheet">
    <header class="cv-header">
      <div v-if="cv.avatar" class="cv-photo-wrap">
        <img
          :src="cv.avatar"
          :alt="'Foto profil ' + cv.rawName"
          class="cv-photo"
          width="300"
          height="390"
        />
      </div>

      <div class="cv-identity">
        <h1 class="cv-name">{{ cv.nameUpper }}</h1>
        <p v-if="cv.locationShort" class="cv-location">{{ cv.locationShort }}</p>
        <p v-if="cv.role" class="cv-role">{{ cv.role }}</p>
        <div class="cv-header-rule" aria-hidden="true"></div>

        <ul class="cv-contact-row" aria-label="Kontak CV">
          <li v-if="cv.phone" class="cv-contact-item">
            <span class="cv-icon-badge" aria-hidden="true">
              <Phone :size="10" :stroke-width="2" />
            </span>
            <a :href="phoneHref" class="cv-contact-link">{{ cv.phone }}</a>
          </li>

          <li v-if="cv.email" class="cv-contact-item">
            <span class="cv-icon-badge" aria-hidden="true">
              <Mail :size="10" :stroke-width="2" />
            </span>
            <a :href="'mailto:' + cv.email" class="cv-contact-link">{{ cv.email }}</a>
          </li>

          <li v-if="cv.linkedinDisplay" class="cv-contact-item cv-contact-item-wide">
            <span class="cv-icon-badge cv-icon-outline" aria-hidden="true">
              <Globe :size="11" :stroke-width="1.9" />
            </span>
            <a
              :href="linkedinHref"
              target="_blank"
              rel="noopener noreferrer"
              class="cv-contact-link"
            >
              {{ cv.linkedinDisplay }}
            </a>
          </li>
        </ul>
      </div>
    </header>

    <section class="cv-section">
      <h2 class="cv-section-title">TENTANG SAYA</h2>
      <p class="cv-bio">{{ cv.bio }}</p>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">PENDIDIKAN</h2>
      <div class="cv-edu-list">
        <div v-for="edu in cv.education" :key="edu.id" class="cv-edu-row">
          <div class="cv-edu-left">
            <p class="cv-edu-period">{{ edu.period }}</p>
            <p class="cv-edu-school">{{ edu.schoolUpper }}</p>
          </div>
          <div class="cv-edu-right">
            <p class="cv-edu-degree">{{ edu.degree }}</p>
            <p v-if="edu.status" class="cv-edu-status">{{ edu.status }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">PENGALAMAN</h2>
      <div class="cv-exp-list">
        <div v-for="exp in cv.experiences" :key="exp.id" class="cv-exp-item">
          <h3 class="cv-exp-heading">{{ exp.heading }}</h3>
          <ul v-if="exp.bullets.length > 0" class="cv-bullet-list">
            <li v-for="(bullet, idx) in exp.bullets" :key="idx">{{ bullet }}</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">SERTIFIKAT DAN PELATIHAN</h2>
      <ul class="cv-bullet-list cv-bullet-bold">
        <li v-for="cert in cv.certifications" :key="cert.id">{{ cert.text }}</li>
      </ul>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">KETERAMPILAN</h2>
      <ul class="cv-bullet-list cv-bullet-bold">
        <li v-for="(skill, idx) in cv.skills" :key="idx">{{ skill }}</li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
.cv-sheet {
  background-color: #ffffff;
  color: #1a1a1a;
  font-family: var(--font-sans), Arial, Helvetica, sans-serif;
  font-size: 12px;
  line-height: 1.48;
  padding: 20px 18px;
  text-align: left;
}

@media (min-width: 640px) {
  .cv-sheet {
    font-size: 12.2px;
    padding: 36px 40px;
  }
}

.cv-header {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 18px;
}

@media (min-width: 640px) {
  .cv-header {
    flex-direction: row;
    align-items: flex-start;
    gap: 20px;
  }
}

.cv-photo-wrap {
  width: 96px;
  flex-shrink: 0;
  aspect-ratio: 3 / 3.9;
  overflow: hidden;
  background-color: #f3f4f6;
}

@media (min-width: 640px) {
  .cv-photo-wrap {
    width: 102px;
  }
}

.cv-photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 15%;
}

.cv-identity {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
}

.cv-name {
  font-family: var(--font-sans), Arial, Helvetica, sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.015em;
  color: #111111;
  margin: 0 0 2px;
  text-wrap: initial;
}

@media (min-width: 640px) {
  .cv-name {
    font-size: 23px;
  }
}

.cv-location {
  font-size: 14px;
  font-weight: 400;
  line-height: 1.3;
  color: #222222;
  margin: 0 0 8px;
}

.cv-role {
  font-size: 15.5px;
  font-weight: 400;
  line-height: 1.3;
  color: #222222;
  margin: 0 0 7px;
}

.cv-header-rule {
  width: 100%;
  height: 1.25px;
  background-color: #333333;
  margin-bottom: 9px;
}

.cv-contact-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.cv-contact-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 10.8px;
  line-height: 1.25;
  color: #222222;
}

.cv-contact-item-wide {
  max-width: 100%;
}

.cv-icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background-color: #1a1a1a;
  color: #ffffff;
  flex-shrink: 0;
}

.cv-icon-outline {
  background-color: transparent;
  color: #1a1a1a;
}

.cv-contact-link {
  color: #222222;
  text-decoration: none;
  word-break: break-word;
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .cv-contact-link:hover {
    color: #000000;
    text-decoration: underline;
  }
}

.cv-section {
  margin-bottom: 14px;
  break-inside: avoid;
}

.cv-section:last-child {
  margin-bottom: 0;
}

.cv-section-title {
  font-family: var(--font-sans), Arial, Helvetica, sans-serif;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.02em;
  color: #111111;
  border-bottom: 1.5px solid #222222;
  padding-bottom: 3px;
  margin: 0 0 8px;
  text-transform: uppercase;
}

.cv-bio {
  font-size: 11.4px;
  line-height: 1.52;
  color: #222222;
  margin: 0;
}

.cv-edu-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cv-edu-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2px;
}

@media (min-width: 640px) {
  .cv-edu-row {
    grid-template-columns: 190px 1fr;
    gap: 16px;
  }
}

.cv-edu-period,
.cv-edu-school,
.cv-edu-status {
  font-size: 11.6px;
  line-height: 1.4;
  color: #222222;
  margin: 0;
}

.cv-edu-degree {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.4;
  color: #111111;
  margin: 0;
}

.cv-exp-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cv-exp-item {
  break-inside: avoid;
}

.cv-exp-heading {
  font-family: var(--font-sans), Arial, Helvetica, sans-serif;
  font-size: 11.6px;
  font-weight: 700;
  line-height: 1.38;
  color: #111111;
  margin: 0 0 3px;
}

.cv-bullet-list {
  margin: 0;
  padding-left: 18px;
  font-size: 11.2px;
  line-height: 1.46;
  color: #222222;
}

.cv-bullet-list li {
  margin-bottom: 2px;
}

.cv-bullet-list li:last-child {
  margin-bottom: 0;
}

.cv-bullet-bold {
  font-weight: 600;
  color: #1a1a1a;
}

@media print {
  .cv-sheet {
    padding: 0;
    font-size: 9.2pt;
    line-height: 1.42;
  }

  .cv-header {
    flex-direction: row;
    align-items: flex-start;
    gap: 16pt;
    margin-bottom: 12pt;
  }

  .cv-photo-wrap {
    width: 72pt;
  }

  .cv-name {
    font-size: 17pt;
  }

  .cv-location {
    font-size: 10.5pt;
    margin-bottom: 6pt;
  }

  .cv-role {
    font-size: 11.5pt;
    margin-bottom: 5pt;
  }

  .cv-header-rule {
    margin-bottom: 6pt;
  }

  .cv-contact-item {
    font-size: 8.2pt;
  }

  .cv-section {
    margin-bottom: 10pt;
  }

  .cv-section-title {
    font-size: 10.8pt;
    margin-bottom: 5pt;
  }

  .cv-bio {
    font-size: 8.7pt;
  }

  .cv-edu-row {
    grid-template-columns: 160pt 1fr;
    gap: 12pt;
  }

  .cv-edu-period,
  .cv-edu-school,
  .cv-edu-status {
    font-size: 8.7pt;
  }

  .cv-edu-degree {
    font-size: 9pt;
  }

  .cv-exp-heading {
    font-size: 8.8pt;
  }

  .cv-bullet-list {
    font-size: 8.4pt;
    line-height: 1.38;
  }
}
</style>
