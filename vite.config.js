import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { loadEnv, resolveDataDir } from './server/env.js'
import { createApiMiddleware } from './server/handler.js'

const portfolioApiPlugin = () => ({
  name: 'portfolio-api-middleware',
  configureServer(server) {
    if (process.env.VERCEL === '1') return
    loadEnv(process.cwd())
    const handleApi = createApiMiddleware({
      rootDir: process.cwd(),
      dataDir: resolveDataDir(process.cwd())
    })
    server.middlewares.use((req, res, next) => {
      handleApi(req, res)
        .then((handled) => {
          if (!handled) next()
        })
        .catch(next)
    })
  }
})

export default defineConfig({
  plugins: [vue(), portfolioApiPlugin()],
  server: {
    port: 3000,
    open: false,
    watch: {
      ignored: ['**/data/**']
    }
  }
})
