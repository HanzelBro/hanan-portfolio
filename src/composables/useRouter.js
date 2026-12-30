import { ref, nextTick } from 'vue'

export const PAGES = [
  { id: 'beranda', hash: '#/', label: 'Beranda', shortLabel: 'Beranda', title: 'Hanan Alghazali - Portofolio' },
  { id: 'proyek', hash: '#/proyek', label: 'Proyek', shortLabel: 'Proyek', title: 'Proyek - Hanan Alghazali' },
  { id: 'rekam-jejak', hash: '#/rekam-jejak', label: 'Rekam Jejak', shortLabel: 'Jejak', title: 'Rekam Jejak - Hanan Alghazali' }
]

export const TRACK_TABS = [
  { id: 'pengalaman', label: 'Pengalaman & Pendidikan' },
  { id: 'sertifikasi', label: 'Sertifikasi' },
  { id: 'keahlian', label: 'Keahlian' }
]

export const PROJECT_LABS = ['saferail', 'spirutwin']

const VALID_TRACK_TABS = new Set(TRACK_TABS.map((t) => t.id))
const VALID_PROJECT_LABS = new Set(PROJECT_LABS)

export const resolveRouteFromHash = (hash = '') => {
  const raw = String(hash).replace(/^#\/?/, '')
  const [pathPart = '', queryPart = ''] = raw.split('?')
  const normalized = pathPart.split('#')[0].trim().toLowerCase()
  const params = new URLSearchParams(queryPart)
  const rawTab = (params.get('tab') || '').trim().toLowerCase()
  const validQueryTab = VALID_TRACK_TABS.has(rawTab) ? rawTab : null
  const rawLab = (params.get('lab') || '').trim().toLowerCase()
  const validQueryLab = VALID_PROJECT_LABS.has(rawLab) ? rawLab : null

  if (normalized === 'admin') {
    return { page: 'admin', tab: null, lab: null, openContact: false }
  }
  if (normalized === 'kontak') {
    return { page: null, tab: null, lab: null, openContact: true }
  }
  if (normalized === 'proyek') {
    return { page: 'proyek', tab: null, lab: validQueryLab, openContact: false }
  }
  if (normalized === 'rekam-jejak' || normalized === 'profil' || normalized === 'pengalaman' || normalized === 'pendidikan') {
    return { page: 'rekam-jejak', tab: validQueryTab || 'pengalaman', lab: null, openContact: false }
  }
  if (normalized === 'kredensial' || normalized === 'sertifikasi') {
    return { page: 'rekam-jejak', tab: 'sertifikasi', lab: null, openContact: false }
  }
  if (normalized === 'keahlian') {
    return { page: 'rekam-jejak', tab: 'keahlian', lab: null, openContact: false }
  }
  return { page: 'beranda', tab: null, lab: null, openContact: false }
}

export const resolvePageFromHash = (hash = '') => {
  return resolveRouteFromHash(hash).page || 'beranda'
}

const getPageById = (pageId) => PAGES.find((p) => p.id === pageId) || PAGES[0]

const buildTrackHash = (tabId) => {
  const safeTab = VALID_TRACK_TABS.has(tabId) ? tabId : 'pengalaman'
  return safeTab === 'pengalaman' ? '#/rekam-jejak' : `#/rekam-jejak?tab=${safeTab}`
}

const currentPage = ref('beranda')
const currentTrackTab = ref('pengalaman')
const currentProjectLab = ref(null)

const scrollToElement = (elementId) => {
  const el = document.getElementById(elementId)
  if (!el) return
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' })
}

export const useRouter = () => {
  const syncFromHash = () => {
    if (typeof window === 'undefined') {
      return { page: currentPage.value, tab: currentTrackTab.value, lab: currentProjectLab.value, openContact: false }
    }
    const route = resolveRouteFromHash(window.location.hash)
    if (route.page === 'admin') {
      currentPage.value = 'admin'
      document.title = 'Editor Konten - Hanan Alghazali'
    } else if (route.page) {
      const page = getPageById(route.page)
      currentPage.value = page.id
      document.title = page.title
    }
    if (route.tab) {
      currentTrackTab.value = route.tab
    }
    currentProjectLab.value = route.lab || null
    return { page: currentPage.value, tab: currentTrackTab.value, lab: route.lab, openContact: route.openContact }
  }

  const navigateTo = async (pageId, options = {}) => {
    if (pageId === 'admin') {
      currentPage.value = 'admin'
      if (typeof document !== 'undefined') {
        document.title = 'Editor Konten - Hanan Alghazali'
      }
      if (typeof window !== 'undefined') {
        if (window.location.hash !== '#/admin') {
          window.location.hash = '#/admin'
        }
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
      return
    }

    const page = getPageById(pageId)
    const isSwitching = currentPage.value !== page.id
    currentPage.value = page.id

    let targetHash = page.hash
    if (page.id === 'rekam-jejak') {
      const nextTab = options.tab && VALID_TRACK_TABS.has(options.tab) ? options.tab : currentTrackTab.value
      currentTrackTab.value = nextTab
      targetHash = buildTrackHash(nextTab)
    } else if (page.id === 'proyek' && options.lab && VALID_PROJECT_LABS.has(options.lab)) {
      currentProjectLab.value = options.lab
      targetHash = `#/proyek?lab=${options.lab}`
    }

    if (typeof document !== 'undefined') {
      document.title = page.title
    }

    if (typeof window !== 'undefined') {
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash
      }

      if (options.scrollToId) {
        await nextTick()
        if (isSwitching) {
          setTimeout(() => scrollToElement(options.scrollToId), 260)
        } else {
          scrollToElement(options.scrollToId)
        }
      } else if (isSwitching || window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
    }
  }

  const setTrackTab = (tabId) => {
    const safeTab = VALID_TRACK_TABS.has(tabId) ? tabId : 'pengalaman'
    currentTrackTab.value = safeTab
    if (typeof window !== 'undefined') {
      const nextHash = buildTrackHash(safeTab)
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash
      }
    }
  }

  const setProjectLab = (labId) => {
    const safeLab = labId && VALID_PROJECT_LABS.has(labId) ? labId : null
    currentProjectLab.value = safeLab
    if (typeof window !== 'undefined' && currentPage.value === 'proyek') {
      const nextHash = safeLab ? `#/proyek?lab=${safeLab}` : '#/proyek'
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash
      }
    }
  }

  const getAdjacentPages = (pageId = currentPage.value) => {
    const idx = PAGES.findIndex((p) => p.id === pageId)
    if (idx === -1) return { prev: null, next: PAGES[1] || null }
    return {
      prev: idx > 0 ? PAGES[idx - 1] : null,
      next: idx < PAGES.length - 1 ? PAGES[idx + 1] : null
    }
  }

  return {
    PAGES,
    TRACK_TABS,
    PROJECT_LABS,
    currentPage,
    currentTrackTab,
    currentProjectLab,
    syncFromHash,
    navigateTo,
    setTrackTab,
    setProjectLab,
    getAdjacentPages
  }
}
