<script setup>
import { computed } from 'vue'
import {
  profileData,
  educationData,
  experiencesData,
  projectsData,
  skillsData,
  certificationsData,
  testScoresData,
  languagesData
} from '../data/portfolioData.js'

const highlightedCerts = computed(() => certificationsData.filter((c) => c.highlight))
</script>

<template>
  <article class="print-only-cv" aria-hidden="true">
    <header class="cv-header">
      <h1 class="cv-name">{{ profileData.name }}</h1>
      <p class="cv-role">{{ profileData.title }}</p>
      <p class="cv-contact">
        {{ profileData.location }} | {{ profileData.email }} | {{ profileData.linkedinDisplay }} | {{ profileData.githubDisplay }} | {{ profileData.credlyDisplay }}
      </p>
    </header>

    <section class="cv-section">
      <h2 class="cv-section-title">Ringkasan</h2>
      <p class="cv-text">{{ profileData.bio }}</p>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Pendidikan</h2>
      <div v-for="edu in educationData" :key="edu.id" class="cv-item">
        <div class="cv-row">
          <strong>{{ edu.school }} - {{ edu.degree }}</strong>
          <span>{{ edu.period }}</span>
        </div>
        <p class="cv-meta">{{ edu.status }} · {{ edu.description }}</p>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Pengalaman, Prestasi & Organisasi</h2>
      <div v-for="exp in experiencesData" :key="exp.id" class="cv-item">
        <div class="cv-row">
          <strong>{{ exp.role }} - {{ exp.company }}</strong>
          <span>{{ exp.period }}</span>
        </div>
        <p class="cv-meta">{{ exp.location }} · {{ exp.type }}</p>
        <ul class="cv-list">
          <li v-for="(item, idx) in exp.achievements" :key="idx">{{ item }}</li>
        </ul>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Proyek Pilihan</h2>
      <div v-for="proj in projectsData" :key="proj.id" class="cv-item">
        <div class="cv-row">
          <strong>{{ proj.title }}</strong>
          <span>{{ proj.metrics }}</span>
        </div>
        <p class="cv-text">{{ proj.summary }}</p>
        <p class="cv-meta">Stack: {{ proj.techStack.join(', ') }}</p>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Keahlian Teknis</h2>
      <div v-for="cat in skillsData" :key="cat.category" class="cv-skill-row">
        <strong>{{ cat.category }}:</strong>
        <span>{{ cat.items.map((i) => i.name).join(', ') }}</span>
      </div>
    </section>

    <section class="cv-section">
      <h2 class="cv-section-title">Sertifikasi Unggulan & Bahasa</h2>
      <ul class="cv-list">
        <li v-for="cert in highlightedCerts" :key="cert.id">
          <strong>{{ cert.name }}</strong> - {{ cert.issuer }} ({{ cert.date }})
        </li>
      </ul>
      <p class="cv-meta">
        Total {{ certificationsData.length }} sertifikat terverifikasi termasuk 11 Google Cloud Skill Badges di Credly.
      </p>
      <p class="cv-text">
        <strong>Skor Tes:</strong>
        {{ testScoresData.map((t) => `${t.name} ${t.score} (${t.date})`).join(' · ') }}
      </p>
      <p class="cv-text">
        <strong>Bahasa:</strong>
        {{ languagesData.map((l) => `${l.name} (${l.level})`).join(' · ') }}
      </p>
    </section>
  </article>
</template>

<style scoped>
.cv-header {
  border-bottom: 1.5px solid #111111;
  padding-bottom: 8px;
  margin-bottom: 12px;
}

.cv-name {
  font-family: Arial, Helvetica, sans-serif;
  font-size: 20pt;
  font-weight: 700;
  color: #111111;
  margin-bottom: 2px;
}

.cv-role {
  font-size: 10.5pt;
  font-weight: 600;
  color: #222222;
  margin-bottom: 3px;
}

.cv-contact {
  font-size: 8.5pt;
  color: #333333;
}

.cv-section {
  margin-bottom: 11px;
  break-inside: avoid;
}

.cv-section-title {
  font-family: Arial, Helvetica, sans-serif;
  font-size: 10pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #111111;
  border-bottom: 0.75px solid #444444;
  padding-bottom: 2px;
  margin-bottom: 5px;
}

.cv-item {
  margin-bottom: 6px;
}

.cv-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 9.5pt;
  color: #111111;
}

.cv-row span {
  white-space: nowrap;
  font-size: 8.8pt;
  color: #333333;
}

.cv-text,
.cv-meta,
.cv-skill-row {
  font-size: 9pt;
  color: #222222;
  line-height: 1.4;
}

.cv-meta {
  color: #444444;
  font-size: 8.6pt;
}

.cv-skill-row {
  margin-bottom: 3px;
}

.cv-list {
  margin: 2px 0 3px 16px;
  font-size: 9pt;
  color: #222222;
}

.cv-list li {
  margin-bottom: 2px;
}
</style>
