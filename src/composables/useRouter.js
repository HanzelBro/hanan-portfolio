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

const VALID_TRACK_TABS = new Set(TRACK_TABS.map((t) => t.id))

export const resolveRouteFromHash = (hash = '') => {
  const raw = String(hash).replace(/^#\/?/, '')
  const [pathPart = '', queryPart = ''] = raw.split('?')
  const normalized = pathPart.split('#')[0].trim().toLowerCase()
  const params = new URLSearchParams(queryPart)
  const rawTab = (params.get('tab') || '').trim().toLowerCase()
  const validQueryTab = VALID_TRACK_TABS.has(rawTab) ? rawTab : null

  if (normalized === 'kontak') {
    return { page: null, tab: null, openContact: true }
  }
  if (normalized === 'proyek') {
    return { page: 'proyek', tab: null, openContact: false }
  }
  if (normalized === 'rekam-jejak' || normalized === 'profil' || normalized === 'pengalaman' || normalized === 'pendidikan') {
    return { page: 'rekam-jejak', tab: validQueryTab || 'pengalaman', openContact: false }
  }
  if (normalized === 'kredensial' || normalized === 'sertifikasi') {
    return { page: 'rekam-jejak', tab: 'sertifikasi', openContact: false }
  }
  if (normalized === 'keahlian') {
    return { page: 'rekam-jejak', tab: 'keahlian', openContact: false }
  }
  return { page: 'beranda', tab: null, openContact: false }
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

const scrollToElement = (elementId) => {
  const el = document.getElementById(elementId)
  if (!el) return
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' })
}

export const useRouter = () => {
  const syncFromHash = () => {
    if (typeof window === 'undefined') {
      return { page: currentPage.value, tab: currentTrackTab.value, openContact: false }
    }
    const route = resolveRouteFromHash(window.location.hash)
    if (route.page) {
      const page = getPageById(route.page)
      currentPage.value = page.id
      document.title = page.title
    }
    if (route.tab) {
      currentTrackTab.value = route.tab
    }
    return { page: currentPage.value, tab: currentTrackTab.value, openContact: route.openContact }
  }

  const navigateTo = async (pageId, options = {}) => {
    const page = getPageById(pageId)
    const isSwitching = currentPage.value !== page.id
    currentPage.value = page.id

    let targetHash = page.hash
    if (page.id === 'rekam-jejak') {
      const nextTab = options.tab && VALID_TRACK_TABS.has(options.tab) ? options.tab : currentTrackTab.value
      currentTrackTab.value = nextTab
      targetHash = buildTrackHash(nextTab)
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
    currentPage,
    currentTrackTab,
    syncFromHash,
    navigateTo,
    setTrackTab,
    getAdjacentPages
  }
}
