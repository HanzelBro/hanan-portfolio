import { createVercelRoute } from './_handler.js'

export default createVercelRoute((req) => {
  let file = req?.query?.file
  if (Array.isArray(file)) file = file[0]
  if (!file) {
    const urlObj = new URL(req?.url || '/', 'http://localhost')
    file = urlObj.searchParams.get('file')
  }
  if (!file || typeof file !== 'string') return null
  return `/uploads/${encodeURIComponent(file)}`
})
