import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
import { hydrateLivePortfolio } from './data/portfolioData.js'

createApp(App).mount('#app')
hydrateLivePortfolio()

if (typeof console !== 'undefined') {
  console.log(
    '%c Hanan Alghazali - Craft Workbench %c\n' +
    'Stack : Vue 3 + Vite + Canvas 2D + Web Audio API\n' +
    'GitHub: https://github.com/HanzelBro\n' +
    'LinkIn: https://www.linkedin.com/in/hanan-alghazali-larp/\n' +
    'Hint  : Ketik "help" di Terminal Interaktif atau tekan Ctrl+K',
    'background:#0f766e;color:#ffffff;font-weight:600;padding:4px 8px;border-radius:4px;',
    'color:#94a3b8;font-family:monospace;line-height:1.6;'
  )
}
