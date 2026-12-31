<script setup>
import { ref, computed, watch, nextTick, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import { useEventListener } from '@vueuse/core'
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import gsap from 'gsap'
import { useRouter } from './composables/useRouter.js'
import { usePet } from './composables/usePet.js'
import { useSound } from './composables/useSound.js'
import { runThemeTransition } from './composables/useViewTransition.js'
import { projectsData, isPreviewMode, resetPortfolioPreview } from './data/portfolioData.js'
import PreviewBanner from './admin/components/PreviewBanner.vue'
import AmbientStage from './components/AmbientStage.vue'
import ScrollProgress from './components/ScrollProgress.vue'
import CommandPalette from './components/CommandPalette.vue'
import Navbar from './components/Navbar.vue'
import MobileBottomNav from './components/MobileBottomNav.vue'
import AntigravityPetDock from './components/AntigravityPetDock.vue'
import HeroSection from './components/HeroSection.vue'
import TechMarquee from './components/TechMarquee.vue'
import FeaturedProjects from './components/FeaturedProjects.vue'
import FeaturedCertifications from './components/FeaturedCertifications.vue'
import InteractiveTerminal from './components/InteractiveTerminal.vue'
import ProjectsSection from './components/ProjectsSection.vue'
import TrackRecordPage from './components/TrackRecordPage.vue'
import ProjectModal from './components/ProjectModal.vue'
import LabModal from './components/LabModal.vue'
import CvModal from './components/CvModal.vue'
import ContactSection from './components/ContactSection.vue'
import FooterSection from './components/FooterSection.vue'
import PrintableCV from './components/PrintableCV.vue'

const AdminPage = defineAsyncComponent(() => import('./admin/AdminPage.vue'))

const STORAGE_KEY = 'color-scheme'
const ROBOTS_META_SELECTOR = 'meta[name="robots"][data-admin-noindex="true"]'

const {
  currentPage,
  currentTrackTab,
  syncFromHash,
  navigateTo,
  setTrackTab,
  getAdjacentPages
} = useRouter()

const pet = usePet()
const { playClick, playToggle } = useSound()

const currentTheme = ref('dark')
const isPaletteOpen = ref(false)
const isContactOpen = ref(false)
const isCvOpen = ref(false)
const selectedProject = ref(null)
const activeLab = ref(null)
const projectCategoryPreset = ref('all')
const pageContainerRef = ref(null)

const adjacentPages = computed(() => getAdjacentPages(currentPage.value))

const readStoredScheme = () => {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

const syncMeta = (val) => {
  const schemeMeta = document.querySelector('meta[name="color-scheme"]')
  if (schemeMeta) {
    schemeMeta.content = val
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]')
  if (themeMeta) {
    themeMeta.content = val === 'light' ? '#f5f7fa' : '#0b0d14'
  }
}

const toggleTheme = (originEvent = null) => {
  const target = currentTheme.value === 'dark' ? 'light' : 'dark'
  playToggle(target === 'light')
  runThemeTransition(async () => {
    currentTheme.value = target
    try {
      localStorage.setItem(STORAGE_KEY, target)
    } catch {
      // Ignore storage access errors
    }
    syncMeta(target)
    await nextTick()
  }, originEvent)
  pet.reactToTheme(target)
}

const handleNavigate = (pageId, options) => {
  playClick()
  if (isContactOpen.value) {
    isContactOpen.value = false
  }
  if (isCvOpen.value) {
    isCvOpen.value = false
  }
  if (gsapCtx) {
    gsapCtx.revert()
    gsapCtx = null
  }
  if (pageId === 'proyek') {
    projectCategoryPreset.value = options?.category || 'all'
  } else {
    projectCategoryPreset.value = 'all'
  }
  navigateTo(pageId, options)
  if (pageId !== 'admin') {
    pet.reactToRoute(pageId, options?.tab || (pageId === 'rekam-jejak' ? currentTrackTab.value : null))
  }
}

const handleEnterPreview = () => {
  handleNavigate('beranda')
}

const handleExitPreview = () => {
  playClick()
  resetPortfolioPreview()
}

watch(
  currentPage,
  (page) => {
    if (typeof document === 'undefined') return
    const existing = document.head.querySelector(ROBOTS_META_SELECTOR)
    if (page === 'admin') {
      if (!existing) {
        const meta = document.createElement('meta')
        meta.setAttribute('name', 'robots')
        meta.setAttribute('content', 'noindex, nofollow')
        meta.setAttribute('data-admin-noindex', 'true')
        document.head.appendChild(meta)
      }
    } else if (existing) {
      existing.remove()
    }
  },
  { immediate: true }
)

const handleTrackTabChange = (tabId) => {
  if (tabId === currentTrackTab.value) return
  playClick()
  setTrackTab(tabId)
  pet.reactToRoute('rekam-jejak', tabId)
}

const handleOpenLab = (labId) => {
  if (labId !== 'saferail' && labId !== 'spirutwin') return
  playClick()
  selectedProject.value = null
  isContactOpen.value = false
  isCvOpen.value = false
  activeLab.value = labId
}

const handleOpenCv = () => {
  playClick()
  selectedProject.value = null
  activeLab.value = null
  isContactOpen.value = false
  isCvOpen.value = true
}

const handleCloseLab = () => {
  activeLab.value = null
  if (typeof window !== 'undefined' && window.location.hash.includes('lab=')) {
    const baseHash = window.location.hash.split('?')[0] || '#/proyek'
    window.history.replaceState(null, '', baseHash)
  }
}

const handleOpenProject = (project) => {
  selectedProject.value = project
  pet.reactToProject(project)
}

const handleOpenProjectFromPalette = (projectId) => {
  const found = projectsData.find((p) => p.id === projectId)
  if (found) {
    selectedProject.value = found
    pet.reactToProject(found)
  }
}

const applyHashSync = () => {
  const route = syncFromHash()
  if (route.openContact) {
    isContactOpen.value = true
  }
  if (route.lab === 'saferail' || route.lab === 'spirutwin') {
    activeLab.value = route.lab
  }
}

useEventListener(window, 'hashchange', applyHashSync)

useEventListener(window, 'storage', (event) => {
  if (event.key === STORAGE_KEY) {
    const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : 'dark'
    currentTheme.value = next
    syncMeta(next)
  }
})

let gsapCtx = null

const animatePageReveals = () => {
  if (gsapCtx) {
    gsapCtx.revert()
    gsapCtx = null
  }
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced || !pageContainerRef.value) return

  gsapCtx = gsap.context(() => {
    const items = gsap.utils.toArray('[data-reveal]')
    if (items.length === 0) return
    gsap.fromTo(
      items,
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      }
    )
  }, pageContainerRef.value)
}

onMounted(() => {
  currentTheme.value = readStoredScheme() ?? 'dark'
  syncMeta(currentTheme.value)
  applyHashSync()
  animatePageReveals()
})

onUnmounted(() => {
  if (gsapCtx) gsapCtx.revert()
})
</script>

<template>
  <template v-if="currentPage === 'admin'">
    <AdminPage
      :current-theme="currentTheme"
      @toggle-theme="toggleTheme"
      @preview="handleEnterPreview"
      @exit-admin="handleNavigate('beranda')"
    />
  </template>

  <template v-else>
    <AmbientStage />
    <ScrollProgress :route-key="currentPage + ':' + currentTrackTab" />

    <div class="app-layout">
    <a href="#main-content" class="skip-link">
      Loncat ke konten utama
    </a>

    <Navbar
      :current-theme="currentTheme"
      :current-page="currentPage"
      :is-contact-open="isContactOpen"
      @toggle-theme="toggleTheme"
      @open-palette="isPaletteOpen = true"
      @navigate="handleNavigate"
      @open-contact="isContactOpen = true"
    />

    <main id="main-content" role="main" class="main-content">
      <Transition name="page-fade" mode="out-in">
        <div :key="currentPage" ref="pageContainerRef" class="page-view">
          <template v-if="currentPage === 'beranda'">
            <HeroSection
              @navigate="handleNavigate"
              @open-contact="isContactOpen = true"
              @open-cv="handleOpenCv"
            />
            <TechMarquee @navigate="handleNavigate" />
            <FeaturedProjects
              @open-project="handleOpenProject"
              @navigate="handleNavigate"
              @open-lab="handleOpenLab"
            />
            <FeaturedCertifications @navigate="handleNavigate" />
            <InteractiveTerminal
              @toggle-theme="toggleTheme"
              @navigate="handleNavigate"
              @open-contact="isContactOpen = true"
              @open-lab="handleOpenLab"
              @open-cv="handleOpenCv"
            />
          </template>

          <template v-else-if="currentPage === 'proyek'">
            <ProjectsSection
              :initial-category="projectCategoryPreset"
              @open-project="handleOpenProject"
              @open-lab="handleOpenLab"
            />
          </template>

          <template v-else-if="currentPage === 'rekam-jejak'">
            <TrackRecordPage
              :active-tab="currentTrackTab"
              @change-tab="handleTrackTabChange"
              @open-cv="handleOpenCv"
            />
          </template>
        </div>
      </Transition>

      <nav class="container page-pager" aria-label="Navigasi antar laman">
        <a
          v-if="adjacentPages.prev"
          :href="adjacentPages.prev.hash"
          class="pager-link pager-prev"
          @click.prevent="handleNavigate(adjacentPages.prev.id)"
        >
          <ArrowLeft class="pager-icon" :size="16" :stroke-width="1.5" aria-hidden="true" />
          <div class="pager-texts">
            <span class="pager-eyebrow mono">Sebelumnya</span>
            <span class="pager-label">{{ adjacentPages.prev.label }}</span>
          </div>
        </a>
        <span v-else class="pager-spacer" aria-hidden="true"></span>

        <a
          v-if="adjacentPages.next"
          :href="adjacentPages.next.hash"
          class="pager-link pager-next"
          @click.prevent="handleNavigate(adjacentPages.next.id)"
        >
          <div class="pager-texts pager-texts-right">
            <span class="pager-eyebrow mono">Selanjutnya</span>
            <span class="pager-label">{{ adjacentPages.next.label }}</span>
          </div>
          <ArrowRight class="pager-icon" :size="16" :stroke-width="1.5" aria-hidden="true" />
        </a>
      </nav>
    </main>

    <FooterSection
      @open-contact="isContactOpen = true"
    />
  </div>

  <MobileBottomNav
    :current-page="currentPage"
    :is-contact-open="isContactOpen"
    @navigate="handleNavigate"
    @open-contact="isContactOpen = true"
  />

  <AntigravityPetDock />

  <ProjectModal
    :project="selectedProject"
    @close="selectedProject = null"
    @open-lab="handleOpenLab"
  />

  <LabModal
    :lab="activeLab"
    @close="handleCloseLab"
    @change-lab="activeLab = $event"
  />

  <ContactSection
    :is-open="isContactOpen"
    @close="isContactOpen = false"
  />

  <CvModal
    :is-open="isCvOpen"
    @close="isCvOpen = false"
  />

  <CommandPalette
    :is-open="isPaletteOpen"
    :current-theme="currentTheme"
    @open="isPaletteOpen = true"
    @close="isPaletteOpen = false"
    @toggle-theme="toggleTheme"
    @open-project="handleOpenProjectFromPalette"
    @navigate="handleNavigate"
    @open-contact="isContactOpen = true"
    @open-lab="handleOpenLab"
    @open-cv="handleOpenCv"
  />

  <PrintableCV />

  <PreviewBanner
    v-if="isPreviewMode"
    @back-to-editor="handleNavigate('admin')"
    @exit-preview="handleExitPreview"
  />
  </template>
</template>

<style scoped>
.app-layout {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
}

.page-view {
  flex-grow: 1;
}

.page-pager {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 28px;
  padding-bottom: 36px;
}

@media (min-width: 768px) {
  .page-pager {
    display: flex;
  }
}

.pager-spacer {
  flex: 1;
}

.pager-link {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  color: var(--text-secondary);
  transition: color var(--dur-fast) var(--ease-out);
}

.pager-next {
  margin-left: auto;
  text-align: right;
}

.pager-texts {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pager-texts-right {
  align-items: flex-end;
}

.pager-eyebrow {
  font-size: 12px;
  letter-spacing: 0;
  color: var(--text-muted);
}

.pager-label {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 600;
  color: inherit;
}

.pager-icon {
  transition: transform var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .pager-link:hover {
    color: var(--accent-subtle-text);
  }

  .pager-prev:hover .pager-icon {
    transform: translateX(-3px);
  }

  .pager-next:hover .pager-icon {
    transform: translateX(3px);
  }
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

@media (prefers-reduced-motion: reduce) {
  .pager-prev:hover .pager-icon,
  .pager-next:hover .pager-icon {
    transform: none;
  }
}
</style>
