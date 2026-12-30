import { reactive, ref } from 'vue'
import rawData from './portfolioData.json' with { type: 'json' }

const cloneDeep = (value) => JSON.parse(JSON.stringify(value))

const replaceObjectInPlace = (target, source) => {
  for (const key of Object.keys(target)) {
    if (!(key in source)) {
      delete target[key]
    }
  }
  Object.assign(target, cloneDeep(source))
}

const replaceArrayInPlace = (target, source) => {
  target.splice(0, target.length, ...cloneDeep(source))
}

const resolvePreviewImage = (src, pendingImageDataUrls) => {
  if (typeof src !== 'string' || !pendingImageDataUrls) return src
  return pendingImageDataUrls[src] || src
}

const injectedData =
  typeof window !== 'undefined' &&
  window.__PORTFOLIO_DATA__ &&
  typeof window.__PORTFOLIO_DATA__ === 'object'
    ? window.__PORTFOLIO_DATA__
    : null

let liveBaseData = cloneDeep(injectedData || rawData)

export const profileData = reactive(cloneDeep(liveBaseData.profileData))
export const experiencesData = reactive(cloneDeep(liveBaseData.experiencesData))
export const projectCategories = reactive(cloneDeep(liveBaseData.projectCategories))
export const projectsData = reactive(cloneDeep(liveBaseData.projectsData))
export const educationData = reactive(cloneDeep(liveBaseData.educationData))
export const certificationCategories = reactive(cloneDeep(liveBaseData.certificationCategories))
export const certificationsData = reactive(cloneDeep(liveBaseData.certificationsData))
export const testScoresData = reactive(cloneDeep(liveBaseData.testScoresData))
export const languagesData = reactive(cloneDeep(liveBaseData.languagesData))
export const marqueeStack = reactive(cloneDeep(liveBaseData.marqueeStack))
export const skillsData = reactive(cloneDeep(liveBaseData.skillsData))

export const isPreviewMode = ref(false)

export const getBasePortfolioSnapshot = () => cloneDeep(liveBaseData)

const applySnapshotInPlace = (snapshot, pendingImageDataUrls = null) => {
  const nextProfile = cloneDeep(snapshot.profileData)
  if (pendingImageDataUrls) {
    nextProfile.avatar = resolvePreviewImage(nextProfile.avatar, pendingImageDataUrls)
  }
  const nextProjects = cloneDeep(snapshot.projectsData)
  if (pendingImageDataUrls) {
    for (const proj of nextProjects) {
      proj.image = resolvePreviewImage(proj.image, pendingImageDataUrls)
    }
  }

  replaceObjectInPlace(profileData, nextProfile)
  replaceArrayInPlace(experiencesData, snapshot.experiencesData)
  replaceArrayInPlace(projectCategories, snapshot.projectCategories)
  replaceArrayInPlace(projectsData, nextProjects)
  replaceArrayInPlace(educationData, snapshot.educationData)
  replaceArrayInPlace(certificationCategories, snapshot.certificationCategories)
  replaceArrayInPlace(certificationsData, snapshot.certificationsData)
  replaceArrayInPlace(testScoresData, snapshot.testScoresData)
  replaceArrayInPlace(languagesData, snapshot.languagesData)
  replaceArrayInPlace(marqueeStack, snapshot.marqueeStack)
  replaceArrayInPlace(skillsData, snapshot.skillsData)
}

export const applyLivePortfolioData = (nextData) => {
  if (!nextData || typeof nextData !== 'object') return
  liveBaseData = cloneDeep(nextData)
  if (!isPreviewMode.value) {
    applySnapshotInPlace(liveBaseData, null)
  }
}

export const hydrateLivePortfolio = async () => {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return false
  try {
    const res = await fetch('/api/portfolio', { cache: 'no-store' })
    const contentType = res.headers.get('content-type') || ''
    if (!res.ok || !contentType.includes('application/json')) return false
    const payload = await res.json()
    if (payload?.data && typeof payload.data === 'object') {
      applyLivePortfolioData(payload.data)
      return true
    }
    return false
  } catch {
    return false
  }
}

export const applyPortfolioPreview = (draftData, pendingImageDataUrls = {}) => {
  applySnapshotInPlace(draftData, pendingImageDataUrls)
  isPreviewMode.value = true
}

export const resetPortfolioPreview = () => {
  applySnapshotInPlace(liveBaseData, null)
  isPreviewMode.value = false
}
