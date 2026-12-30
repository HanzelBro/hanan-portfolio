<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useEventListener } from '@vueuse/core'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AmbientStage from './components/AmbientStage.vue'
import ScrollProgress from './components/ScrollProgress.vue'
import CommandPalette from './components/CommandPalette.vue'
import Navbar from './components/Navbar.vue'
import HeroSection from './components/HeroSection.vue'
import TechMarquee from './components/TechMarquee.vue'
import InteractiveTerminal from './components/InteractiveTerminal.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import ProjectsSection from './components/ProjectsSection.vue'
import EducationSection from './components/EducationSection.vue'
import SkillsSection from './components/SkillsSection.vue'
import ContactSection from './components/ContactSection.vue'
import FooterSection from './components/FooterSection.vue'

gsap.registerPlugin(ScrollTrigger)

const STORAGE_KEY = 'color-scheme'
const SECTION_IDS = ['tentang', 'terminal', 'pengalaman', 'proyek', 'pendidikan', 'keahlian', 'kontak']

const currentTheme = ref('dark')
const activeSection = ref('tentang')
const isPaletteOpen = ref(false)
const projectsSectionRef = ref(null)

const readStoredScheme = () => {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

const syncMeta = (val) => {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.content = val
  }
}

const toggleTheme = () => {
  const target = currentTheme.value === 'dark' ? 'light' : 'dark'
  currentTheme.value = target
  try {
    localStorage.setItem(STORAGE_KEY, target)
  } catch {
    // Ignore storage access errors
  }
  syncMeta(target)
}

const handleOpenProjectFromPalette = async (projectId) => {
  document.getElementById('proyek')?.scrollIntoView({ behavior: 'smooth' })
  await nextTick()
  projectsSectionRef.value?.openProjectById(projectId)
}

useEventListener(window, 'storage', (event) => {
  if (event.key === STORAGE_KEY) {
    const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'dark'
    currentTheme.value = next
    syncMeta(next)
  }
})

let observer = null
let gsapCtx = null

onMounted(() => {
  currentTheme.value = readStoredScheme() ?? 'dark'
  syncMeta(currentTheme.value)

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeSection.value = entry.target.id
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    )

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
  }

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!prefersReduced) {
    gsapCtx = gsap.context(() => {
      const items = gsap.utils.toArray('[data-reveal]')
      items.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true
            }
          }
        )
      })
    })
  }
})

onUnmounted(() => {
  if (observer) observer.disconnect()
  if (gsapCtx) gsapCtx.revert()
})
</script>

<template>
  <AmbientStage />
  <ScrollProgress />

  <div class="app-layout">
    <a href="#main-content" class="skip-link">
      Loncat ke konten utama
    </a>

    <Navbar
      :current-theme="currentTheme"
      :active-section="activeSection"
      @toggle-theme="toggleTheme"
      @open-palette="isPaletteOpen = true"
    />

    <main id="main-content" role="main" class="main-content">
      <HeroSection @open-palette="isPaletteOpen = true" />
      <TechMarquee />
      <InteractiveTerminal @toggle-theme="toggleTheme" />
      <ExperienceSection />
      <ProjectsSection ref="projectsSectionRef" />
      <EducationSection />
      <SkillsSection />
      <ContactSection />
    </main>

    <FooterSection />
  </div>

  <CommandPalette
    :is-open="isPaletteOpen"
    :current-theme="currentTheme"
    @open="isPaletteOpen = true"
    @close="isPaletteOpen = false"
    @toggle-theme="toggleTheme"
    @open-project="handleOpenProjectFromPalette"
  />
</template>

<style scoped>
.app-layout {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex-grow: 1;
}

.skip-link {
  position: absolute;
  top: -100px;
  left: 16px;
  z-index: 999;
  padding: 12px 16px;
  background-color: var(--accent);
  color: var(--accent-contrast);
  font-size: 14px;
  font-weight: 500;
  border-radius: var(--radius-md);
  transition: top var(--dur-fast) var(--ease-out);
}

.skip-link:focus {
  top: 16px;
}
</style>
