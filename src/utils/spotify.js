const SPOTIFY_TYPES = new Set(['playlist', 'track', 'album', 'episode'])
const SPOTIFY_ID_RE = /^[A-Za-z0-9]{10,32}$/

const EMPTY_RESULT = {
  valid: false,
  type: null,
  id: null,
  embedUrl: '',
  openUrl: '',
  height: 152
}

export const parseSpotifyUrl = (rawUrl, options = {}) => {
  if (typeof rawUrl !== 'string') return { ...EMPTY_RESULT }
  const trimmed = rawUrl.trim()
  if (!trimmed) return { ...EMPTY_RESULT }

  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ...EMPTY_RESULT }
  }

  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'open.spotify.com') {
    return { ...EMPTY_RESULT }
  }

  const segments = parsed.pathname.split('/').filter(Boolean)
  let index = 0
  if (segments[index] && /^intl-[a-z-]+$/i.test(segments[index])) {
    index += 1
  }
  if (segments[index] === 'embed') {
    index += 1
  }

  const type = segments[index]
  const id = segments[index + 1]
  if (!type || !id || !SPOTIFY_TYPES.has(type) || !SPOTIFY_ID_RE.test(id)) {
    return { ...EMPTY_RESULT }
  }

  const themeParam = options.theme === 'light' ? '1' : '0'
  return {
    valid: true,
    type,
    id,
    embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=${themeParam}`,
    openUrl: `https://open.spotify.com/${type}/${id}`,
    height: 152
  }
}
