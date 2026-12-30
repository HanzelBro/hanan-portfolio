<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import {
  Droplets,
  Thermometer,
  Sun,
  Send,
  RotateCcw,
  Trash2,
  Sprout,
  Activity,
  Volume2,
  VolumeX
} from 'lucide-vue-next'
import { useSound } from '../composables/useSound.js'
import { usePet } from '../composables/usePet.js'

const { alertSoundEnabled, toggleAlertSound, playClick, playBell, playAlert } = useSound()
const { say, triggerJump } = usePet()

const ph = ref(9.6)
const temp = ref(31.0)
const light = ref(4500)
const botLogs = ref([])
const logBoxRef = ref(null)

let logSeq = 0
let lastAlertKey = 'ok'

const formatClock = () => {
  const now = new Date()
  return [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0')
  ].join(':')
}

const pushLog = async (msg, tone = 'info', tag = '@SpiruTwinBot') => {
  logSeq += 1
  botLogs.value.push({
    id: logSeq,
    ts: formatClock(),
    tag,
    msg,
    tone
  })
  if (botLogs.value.length > 40) {
    botLogs.value.splice(0, botLogs.value.length - 40)
  }
  await nextTick()
  if (logBoxRef.value) {
    logBoxRef.value.scrollTop = logBoxRef.value.scrollHeight
  }
}

const phState = computed(() => {
  if (ph.value >= 9.0 && ph.value <= 10.5) return 'ok'
  if (ph.value >= 8.2 && ph.value <= 11.0) return 'warn'
  return 'crit'
})

const tempState = computed(() => {
  if (temp.value >= 28 && temp.value <= 35) return 'ok'
  if (temp.value >= 24 && temp.value <= 38) return 'warn'
  return 'crit'
})

const lightState = computed(() => {
  if (light.value >= 3000 && light.value <= 6000) return 'ok'
  if (light.value >= 2000 && light.value <= 7500) return 'warn'
  return 'crit'
})

const healthScore = computed(() => {
  const phDiff = ph.value < 9.0 ? 9.0 - ph.value : ph.value > 10.5 ? ph.value - 10.5 : 0
  const tempDiff = temp.value < 28 ? 28 - temp.value : temp.value > 35 ? temp.value - 35 : 0
  const lightDiff = light.value < 3000 ? (3000 - light.value) / 1000 : light.value > 6000 ? (light.value - 6000) / 1000 : 0

  const penalty = phDiff * 24 + tempDiff * 7.5 + lightDiff * 11
  return Math.max(12, Math.min(100, Math.round(100 - penalty)))
})

const pondStatus = computed(() => {
  if (phState.value === 'crit' || tempState.value === 'crit' || lightState.value === 'crit' || healthScore.value < 50) {
    return { code: 'crit', label: 'Kritis', tone: 'error' }
  }
  if (phState.value === 'warn' || tempState.value === 'warn' || lightState.value === 'warn' || healthScore.value < 85) {
    return { code: 'warn', label: 'Perhatian', tone: 'amber' }
  }
  return { code: 'ok', label: 'Optimal', tone: 'success' }
})

const biomassGl = computed(() => {
  const val = 0.38 + (healthScore.value / 100) * 1.1
  return val.toFixed(2)
})

const harvestAdvice = computed(() => {
  if (pondStatus.value.code === 'crit') return 'Tunda Panen: Stabilkan Parameter'
  if (pondStatus.value.code === 'ok' && Number(biomassGl.value) >= 1.25) return 'Siap Panen (Kultur Padat)'
  return 'Tumbuh Stabil (3-5 Hari)'
})

const pondFillColor = computed(() => {
  if (pondStatus.value.code === 'crit') return '#647448'
  if (pondStatus.value.code === 'warn') return '#1c7c68'
  const t = (healthScore.value - 70) / 30
  if (t > 0.65) return '#0f766e'
  return '#128574'
})

const bubbleOpacity = computed(() => {
  return Math.max(0.25, Math.min(0.95, healthScore.value / 100)).toFixed(2)
})

const alertSummary = computed(() => {
  const issues = []
  if (phState.value !== 'ok') issues.push(`pH ${ph.value.toFixed(1)} (${ph.value < 9.0 ? 'rendah' : 'tinggi'})`)
  if (tempState.value !== 'ok') issues.push(`Suhu ${temp.value.toFixed(1)} C (${temp.value < 28 ? 'dingin' : 'panas'})`)
  if (lightState.value !== 'ok') issues.push(`Cahaya ${light.value} lux (${light.value < 3000 ? 'redup' : 'terlalu terik'})`)
  return issues
})

watch(
  () => `${pondStatus.value.code}:${phState.value}:${tempState.value}:${lightState.value}`,
  (nextKey) => {
    const [statusCode] = nextKey.split(':')
    if (nextKey === lastAlertKey) return
    const prevCode = lastAlertKey.split(':')[0]
    lastAlertKey = nextKey

    if (statusCode === 'ok' && prevCode !== 'ok') {
      pushLog('Kolam K01 kembali stabil. Semua parameter dalam rentang ideal.', 'success', '[PULIH]')
      return
    }

    if (statusCode === 'warn' || statusCode === 'crit') {
      const detail = alertSummary.value.join(', ')
      pushLog(
        `Kolam K01: ${detail}. Skor kultur ${healthScore.value}%.`,
        statusCode === 'crit' ? 'error' : 'amber',
        '[ALERT]'
      )
      if (statusCode === 'crit') {
        playAlert()
        triggerJump()
        say(`SpiruTwin Alert: Kolam K01 kritis (${detail})`, 'excited', 4000)
      } else if (statusCode === 'warn' && prevCode === 'ok') {
        playBell()
      }
    }
  }
)

const applyPreset = (preset) => {
  playClick()
  if (preset === 'ideal') {
    ph.value = 9.6
    temp.value = 31.0
    light.value = 4500
    pushLog('Preset diterapkan: Kondisi Ideal (pH 9.6, 31.0 C, 4500 lux)', 'success', '[SIM]')
  } else if (preset === 'hot') {
    ph.value = 10.3
    temp.value = 39.5
    light.value = 7800
    pushLog('Preset diterapkan: Simulasi Suhu Tinggi & Terik', 'amber', '[SIM]')
  } else if (preset === 'low-ph') {
    ph.value = 7.6
    temp.value = 26.5
    light.value = 2400
    pushLog('Preset diterapkan: Simulasi pH Rendah', 'amber', '[SIM]')
  }
}

const sendCommand = (cmd) => {
  playClick()
  if (cmd === '/status') {
    pushLog(
      `Status K01: ${pondStatus.value.label.toUpperCase()} (${healthScore.value}%) | Biomassa ${biomassGl.value} g/L`,
      pondStatus.value.tone === 'error' ? 'error' : pondStatus.value.tone === 'amber' ? 'amber' : 'success',
      '/status'
    )
  } else if (cmd === '/kolam K01') {
    pushLog(
      `pH=${ph.value.toFixed(1)} | Suhu=${temp.value.toFixed(1)} C | Cahaya=${light.value} lux | ${harvestAdvice.value}`,
      'info',
      '/kolam K01'
    )
  }
}

const resetSimulation = () => {
  playClick()
  ph.value = 9.6
  temp.value = 31.0
  light.value = 4500
  pushLog('Kalibrasi ulang selesai. Kolam K01 siap dipantau.', 'info', '[SYS]')
}

const clearLogs = () => {
  playClick()
  botLogs.value = []
}

onMounted(() => {
  pushLog('SpiruTwin aktif (KMIPN VIII 2026 - Tech Crusaders)', 'info', '[BOOT]')
  pushLog('Webhook @SpiruTwinBot terhubung. Gunakan /status atau geser slider sensor.', 'success', '[OK]')
})
</script>

<template>
  <div class="spirutwin-lab">
    <div class="st-stage-col">
      <div class="st-canvas-wrap">
        <svg
          class="st-schematic"
          viewBox="0 0 640 240"
          role="img"
          aria-label="Visualisasi Digital Twin kolam raceway Spirulina SpiruTwin"
        >
          <defs>
            <pattern id="st-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                stroke-width="0.6"
                opacity="0.14"
              />
            </pattern>
            <linearGradient id="st-pond-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" :stop-color="pondFillColor" stop-opacity="0.96" />
              <stop offset="100%" :stop-color="pondFillColor" stop-opacity="0.72" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="640" height="240" class="st-bg" />
          <rect x="0" y="0" width="640" height="240" fill="url(#st-grid)" class="st-grid-ink" />

          <text x="18" y="24" class="st-svg-title">KOLAM K01 · DIGITAL TWIN SPIRULINA</text>
          <text x="622" y="24" text-anchor="end" :class="['st-svg-title', 'tone-svg-' + pondStatus.tone]">
            {{ pondStatus.label.toUpperCase() }} · {{ healthScore }}%
          </text>

          <!-- Outer Raceway Concrete Rim -->
          <rect x="52" y="54" width="536" height="128" rx="64" class="st-pond-rim" />

          <!-- Live Dynamic Spirulina Culture Water -->
          <rect x="64" y="66" width="512" height="104" rx="52" fill="url(#st-pond-grad)" class="st-water" />

          <!-- Flow Circulation Guide Paths -->
          <rect
            x="84"
            y="84"
            width="472"
            height="68"
            rx="34"
            fill="none"
            class="st-flow-track"
            :style="{ opacity: bubbleOpacity }"
          />

          <!-- Center Raceway Baffle Divider -->
          <rect x="168" y="113" width="304" height="10" rx="5" class="st-baffle" />

          <!-- Paddlewheel Indicator (Left Channel) -->
          <g transform="translate(116 118)">
            <circle cx="0" cy="0" r="18" class="st-wheel-ring" />
            <g class="st-wheel-spin">
              <line x1="-14" y1="0" x2="14" y2="0" class="st-wheel-blade" />
              <line x1="0" y1="-14" x2="0" y2="14" class="st-wheel-blade" />
              <line x1="-10" y1="-10" x2="10" y2="10" class="st-wheel-blade" />
              <line x1="10" y1="-10" x2="-10" y2="10" class="st-wheel-blade" />
            </g>
            <circle cx="0" cy="0" r="4" class="st-wheel-hub" />
          </g>

          <!-- Culture Cells / Oxygen Bubbles -->
          <g :style="{ opacity: bubbleOpacity }">
            <circle cx="215" cy="92" r="3" class="st-bubble b1" />
            <circle cx="310" cy="98" r="2.5" class="st-bubble b2" />
            <circle cx="420" cy="90" r="3.5" class="st-bubble b3" />
            <circle cx="512" cy="112" r="3" class="st-bubble b1" />
            <circle cx="458" cy="144" r="2.8" class="st-bubble b2" />
            <circle cx="348" cy="148" r="3.2" class="st-bubble b3" />
            <circle cx="232" cy="142" r="2.5" class="st-bubble b1" />
          </g>

          <!-- Sensor Probes -->
          <g transform="translate(220 206)">
            <line x1="0" y1="-14" x2="0" y2="-40" class="st-probe-wire" />
            <rect x="-46" y="-12" width="92" height="24" rx="5" class="st-probe-pill" />
            <text x="0" y="4" text-anchor="middle" :class="['st-probe-text', 'st-' + phState]">
              pH {{ ph.toFixed(1) }}
            </text>
          </g>

          <g transform="translate(340 206)">
            <line x1="0" y1="-14" x2="0" y2="-40" class="st-probe-wire" />
            <rect x="-50" y="-12" width="100" height="24" rx="5" class="st-probe-pill" />
            <text x="0" y="4" text-anchor="middle" :class="['st-probe-text', 'st-' + tempState]">
              TEMP {{ temp.toFixed(1) }} C
            </text>
          </g>

          <g transform="translate(466 206)">
            <line x1="0" y1="-14" x2="0" y2="-40" class="st-probe-wire" />
            <rect x="-54" y="-12" width="108" height="24" rx="5" class="st-probe-pill" />
            <text x="0" y="4" text-anchor="middle" :class="['st-probe-text', 'st-' + lightState]">
              LUX {{ light }}
            </text>
          </g>
        </svg>
      </div>

      <div class="st-telemetry" aria-live="polite">
        <div class="st-metric">
          <span class="st-metric-label">Status Kolam</span>
          <span :class="['st-metric-val', 'mono', 'tone-' + pondStatus.tone]">
            {{ pondStatus.label }}
          </span>
        </div>
        <div class="st-metric">
          <span class="st-metric-label">Estimasi Biomassa</span>
          <span class="st-metric-val mono">{{ biomassGl }} g/L</span>
        </div>
        <div class="st-metric">
          <span class="st-metric-label">Kualitas Kultur</span>
          <span class="st-metric-val mono">{{ healthScore }}%</span>
        </div>
        <div class="st-metric">
          <span class="st-metric-label">Rekomendasi</span>
          <span :class="['st-metric-val', 'tone-' + pondStatus.tone]">
            {{ harvestAdvice }}
          </span>
        </div>
      </div>
    </div>

    <div class="st-control-col">
      <div class="st-controls-panel">
        <div class="st-preset-row" role="group" aria-label="Skenario kondisi kolam">
          <button type="button" class="st-chip-btn" @click="applyPreset('ideal')">
            <Sprout :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>Kondisi Ideal</span>
          </button>
          <button type="button" class="st-chip-btn" @click="applyPreset('hot')">
            <Thermometer :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>Suhu Tinggi</span>
          </button>
          <button type="button" class="st-chip-btn" @click="applyPreset('low-ph')">
            <Droplets :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>pH Rendah</span>
          </button>
          <button
            type="button"
            :class="['st-chip-btn', { active: alertSoundEnabled }]"
            :aria-pressed="alertSoundEnabled"
            @click="toggleAlertSound"
          >
            <Volume2 v-if="alertSoundEnabled" :size="13" :stroke-width="1.6" aria-hidden="true" />
            <VolumeX v-else :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>Alarm: {{ alertSoundEnabled ? 'On' : 'Off' }}</span>
          </button>
          <button
            type="button"
            class="st-icon-btn"
            aria-label="Reset parameter kolam"
            title="Reset"
            @click="resetSimulation"
          >
            <RotateCcw :size="14" :stroke-width="1.6" aria-hidden="true" />
          </button>
        </div>

        <label class="st-slider-wrap">
          <span class="st-slider-head">
            <span class="st-slider-label">
              <Droplets :size="13" :stroke-width="1.6" aria-hidden="true" />
              <span>pH Air</span>
              <span class="st-ideal mono">(ideal 9.0-10.5)</span>
            </span>
            <span :class="['mono', 'st-slider-val', 'st-' + phState]">{{ ph.toFixed(1) }}</span>
          </span>
          <input
            v-model.number="ph"
            type="range"
            min="7.0"
            max="11.5"
            step="0.1"
            class="st-range"
          />
        </label>

        <label class="st-slider-wrap">
          <span class="st-slider-head">
            <span class="st-slider-label">
              <Thermometer :size="13" :stroke-width="1.6" aria-hidden="true" />
              <span>Suhu Kolam</span>
              <span class="st-ideal mono">(ideal 28-35 C)</span>
            </span>
            <span :class="['mono', 'st-slider-val', 'st-' + tempState]">{{ temp.toFixed(1) }} C</span>
          </span>
          <input
            v-model.number="temp"
            type="range"
            min="20"
            max="42"
            step="0.5"
            class="st-range"
          />
        </label>

        <label class="st-slider-wrap">
          <span class="st-slider-head">
            <span class="st-slider-label">
              <Sun :size="13" :stroke-width="1.6" aria-hidden="true" />
              <span>Intensitas Cahaya</span>
              <span class="st-ideal mono">(ideal 3000-6000)</span>
            </span>
            <span :class="['mono', 'st-slider-val', 'st-' + lightState]">{{ light }} lux</span>
          </span>
          <input
            v-model.number="light"
            type="range"
            min="1000"
            max="9000"
            step="100"
            class="st-range"
          />
        </label>
      </div>

      <div class="st-bot">
        <div class="st-bot-head">
          <span class="st-bot-title mono">
            <Activity :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>@SpiruTwinBot · Webhook</span>
          </span>
          <button
            type="button"
            class="st-clear-btn"
            aria-label="Bersihkan log bot Telegram"
            title="Bersihkan log"
            @click="clearLogs"
          >
            <Trash2 :size="13" :stroke-width="1.6" aria-hidden="true" />
          </button>
        </div>

        <div ref="logBoxRef" class="st-bot-body mono" role="log" aria-live="polite">
          <p
            v-for="entry in botLogs"
            :key="entry.id"
            :class="['st-log-line', 'tone-' + entry.tone]"
          >
            <span class="st-log-ts">[{{ entry.ts }}]</span>
            <span class="st-log-tag">{{ entry.tag }}</span>
            <span>{{ entry.msg }}</span>
          </p>
          <p v-if="botLogs.length === 0" class="st-log-empty">
            Log bot kosong. Gunakan /status atau ubah parameter kolam.
          </p>
        </div>

        <div class="st-bot-cmds">
          <button type="button" class="st-cmd-btn mono" @click="sendCommand('/status')">
            <Send :size="12" :stroke-width="1.6" aria-hidden="true" />
            <span>/status</span>
          </button>
          <button type="button" class="st-cmd-btn mono" @click="sendCommand('/kolam K01')">
            <Send :size="12" :stroke-width="1.6" aria-hidden="true" />
            <span>/kolam K01</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spirutwin-lab {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 860px) {
  .spirutwin-lab {
    grid-template-columns: 1.25fr 0.75fr;
    align-items: start;
  }
}

.st-stage-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.st-canvas-wrap {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--bg-body);
}

.st-schematic {
  display: block;
  width: 100%;
  height: auto;
}

.st-bg {
  fill: var(--bg-body);
}

.st-grid-ink {
  color: var(--border-strong);
}

.st-svg-title {
  font-family: var(--font-mono);
  font-size: 10px;
  fill: var(--text-muted);
}

.tone-svg-success {
  fill: var(--success);
}

.tone-svg-amber {
  fill: var(--accent-amber);
}

.tone-svg-error {
  fill: var(--error);
}

.st-pond-rim {
  fill: var(--bg-raised);
  stroke: var(--border-strong);
  stroke-width: 2;
}

.st-water {
  transition: opacity 280ms var(--ease-out);
}

.st-flow-track {
  stroke: rgba(255, 255, 255, 0.34);
  stroke-width: 1.8;
  stroke-dasharray: 10 12;
  animation: st-flow 6s linear infinite;
}

@keyframes st-flow {
  from { stroke-dashoffset: 0; }
  to { stroke-dashoffset: -44; }
}

.st-baffle {
  fill: var(--bg-body);
  stroke: var(--border-strong);
  stroke-width: 1.5;
}

.st-wheel-ring {
  fill: color-mix(in srgb, var(--bg-body) 45%, transparent);
  stroke: rgba(255, 255, 255, 0.6);
  stroke-width: 1.5;
}

.st-wheel-spin {
  transform-box: fill-box;
  transform-origin: center;
  animation: st-spin 4.5s linear infinite;
}

@keyframes st-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.st-wheel-blade {
  stroke: rgba(255, 255, 255, 0.85);
  stroke-width: 2;
  stroke-linecap: round;
}

.st-wheel-hub {
  fill: var(--accent-amber);
}

.st-bubble {
  fill: rgba(255, 255, 255, 0.68);
}

.b1 { animation: st-float 3.6s ease-in-out infinite; }
.b2 { animation: st-float 4.4s ease-in-out 0.6s infinite; }
.b3 { animation: st-float 3.9s ease-in-out 1.1s infinite; }

@keyframes st-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.st-probe-wire {
  stroke: var(--border-strong);
  stroke-width: 1.4;
  stroke-dasharray: 3 3;
}

.st-probe-pill {
  fill: var(--bg-surface);
  stroke: var(--border-strong);
  stroke-width: 1.2;
}

.st-probe-text {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 500;
}

.st-ok { fill: var(--success); color: var(--success); }
.st-warn { fill: var(--accent-amber); color: var(--accent-amber); }
.st-crit { fill: var(--error); color: var(--error); }

.st-telemetry {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (min-width: 560px) {
  .st-telemetry {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.st-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
}

.st-metric-label {
  font-size: 11px;
  color: var(--text-muted);
}

.st-metric-val {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.35;
}

.tone-success { color: var(--success); }
.tone-amber { color: var(--accent-amber); }
.tone-error { color: var(--error); }

.st-control-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.st-controls-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
}

.st-preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.st-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
}

.st-chip-btn.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.st-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: auto;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: transparent;
  color: var(--text-muted);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .st-chip-btn:hover,
  .st-icon-btn:hover,
  .st-cmd-btn:hover,
  .st-clear-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.st-slider-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.st-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.st-slider-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.st-ideal {
  font-size: 10.5px;
  color: var(--text-muted);
}

.st-slider-val {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.st-range {
  width: 100%;
  accent-color: var(--accent);
}

.st-bot {
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  overflow: hidden;
}

.st-bot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  background-color: var(--bg-raised);
  border-bottom: 1px solid var(--border-hairline);
}

.st-bot-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.st-clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}

.st-bot-body {
  height: 128px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 11.5px;
  line-height: 1.45;
}

.st-log-line {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
  color: var(--text-secondary);
}

.st-log-line.tone-success { color: var(--success); }
.st-log-line.tone-amber { color: var(--accent-amber); }
.st-log-line.tone-error { color: var(--error); }

.st-log-ts {
  color: var(--text-muted);
}

.st-log-tag {
  font-weight: 600;
}

.st-log-empty {
  color: var(--text-muted);
}

.st-bot-cmds {
  display: flex;
  gap: 6px;
  padding: 8px 12px;
  border-top: 1px solid var(--border-hairline);
  background-color: color-mix(in srgb, var(--bg-body) 65%, transparent);
}

.st-cmd-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-card);
  color: var(--accent-subtle-text);
  font-size: 11.5px;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .st-flow-track,
  .st-wheel-spin,
  .b1,
  .b2,
  .b3 {
    animation: none;
  }
}
</style>
