<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import {
  Play,
  RotateCcw,
  TriangleAlert,
  ShieldAlert,
  Volume2,
  VolumeX,
  Trash2,
  Cpu
} from 'lucide-vue-next'
import { useSound } from '../composables/useSound.js'
import { usePet } from '../composables/usePet.js'

const { alertSoundEnabled, toggleAlertSound, playClick, playBell, playAlert } = useSound()
const { say, triggerJump } = usePet()

const trainActive = ref(false)
const trainProgress = ref(-18)
const trainSpeedKmh = ref(95)
const obstacleEnabled = ref(false)
const emergencyOverride = ref(false)
const gateAngle = ref(0)
const lightPhase = ref(false)
const serialLogs = ref([])
const logBoxRef = ref(null)

let rafId = null
let lastTs = 0
let lightAccum = 0
let bellAccum = 0
let startEpoch = Date.now()
let logSeq = 0
let reducedMotion = false
let reducedTimer = null

let prevSensorA = false
let prevSensorB = false
let prevGateClosed = false
let prevAiAlert = false

const formatTimestamp = () => {
  const sec = (Date.now() - startEpoch) / 1000
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`
}

const pushLog = async (msg, tone = 'info') => {
  logSeq += 1
  serialLogs.value.push({
    id: logSeq,
    ts: formatTimestamp(),
    msg,
    tone
  })
  if (serialLogs.value.length > 40) {
    serialLogs.value.splice(0, serialLogs.value.length - 40)
  }
  await nextTick()
  if (logBoxRef.value) {
    logBoxRef.value.scrollTop = logBoxRef.value.scrollHeight
  }
}

const sensorATriggered = computed(
  () => trainActive.value && trainProgress.value >= 2 && trainProgress.value <= 26
)

const sensorBTriggered = computed(
  () => trainActive.value && trainProgress.value >= 74 && trainProgress.value <= 96
)

const gateShouldClose = computed(
  () =>
    emergencyOverride.value ||
    (trainActive.value && trainProgress.value >= 2 && trainProgress.value <= 80)
)

const warningActive = computed(
  () => gateShouldClose.value || (trainActive.value && trainProgress.value >= -2 && trainProgress.value <= 86)
)

const aiAlertActive = computed(
  () => obstacleEnabled.value && (gateShouldClose.value || trainActive.value)
)

const systemStatus = computed(() => {
  if (emergencyOverride.value) return { code: 'EMERGENCY', label: 'Darurat Manual', tone: 'error' }
  if (aiAlertActive.value) return { code: 'OBSTACLE_ALERT', label: 'Peringatan AI: Penghalang', tone: 'error' }
  if (gateAngle.value >= 80) return { code: 'LOCKED', label: 'Palang Tertutup', tone: 'amber' }
  if (warningActive.value) return { code: 'APPROACHING', label: 'Kereta Mendekat', tone: 'amber' }
  return { code: 'SAFE', label: 'Jalur Aman', tone: 'success' }
})

const sensorDistanceCm = computed(() => {
  if (!trainActive.value) return 400
  const distToCrossing = Math.abs(50 - trainProgress.value)
  return Math.max(18, Math.min(400, Math.round(distToCrossing * 6.5)))
})

const trainSvgX = computed(() => {
  // Maps -18..118 to SVG x -130..670
  return -130 + ((trainProgress.value + 18) / 136) * 800
})

const leftArmTransform = computed(() => `rotate(${(-82 + (gateAngle.value / 90) * 82).toFixed(1)} 258 104)`)
const rightArmTransform = computed(() => `rotate(${(82 - (gateAngle.value / 90) * 82).toFixed(1)} 382 146)`)

const evaluateTransitions = () => {
  if (sensorATriggered.value && !prevSensorA) {
    pushLog(`SENSOR_A TRIGGERED (dist=${sensorDistanceCm.value}cm)`, 'amber')
  }
  prevSensorA = sensorATriggered.value

  if (gateShouldClose.value && !prevGateClosed) {
    pushLog('SERVO_GATE -> 90deg (CLOSING)', 'info')
  } else if (!gateShouldClose.value && prevGateClosed) {
    pushLog('SERVO_GATE -> 0deg (OPENING)', 'success')
  }
  prevGateClosed = gateShouldClose.value

  if (sensorBTriggered.value && !prevSensorB) {
    pushLog('SENSOR_B CLEARED (train exited crossing)', 'success')
  }
  prevSensorB = sensorBTriggered.value

  if (aiAlertActive.value && !prevAiAlert) {
    pushLog('AI_CAM ALERT: OBSTACLE_ON_TRACK (conf=0.96)', 'error')
    if (alertSoundEnabled.value) playAlert()
    triggerJump()
    say('SafeRail AI mendeteksi penghalang di perlintasan!', 'excited', 3800)
  } else if (!aiAlertActive.value && prevAiAlert) {
    pushLog('AI_CAM CLEAR: crossing unobstructed', 'success')
  }
  prevAiAlert = aiAlertActive.value
}

const stepSimulation = (dt) => {
  if (trainActive.value) {
    const speedUnits = (trainSpeedKmh.value / 95) * 22
    trainProgress.value += speedUnits * dt
    if (trainProgress.value >= 118) {
      trainActive.value = false
      trainProgress.value = -18
      pushLog('SYSTEM READY: track clear, waiting next train', 'success')
    }
  }

  const targetAngle = gateShouldClose.value ? 90 : 0
  if (Math.abs(targetAngle - gateAngle.value) > 0.2) {
    const dir = targetAngle > gateAngle.value ? 1 : -1
    const nextAngle = gateAngle.value + dir * 140 * dt
    gateAngle.value = dir > 0 ? Math.min(targetAngle, nextAngle) : Math.max(targetAngle, nextAngle)
  } else {
    gateAngle.value = targetAngle
  }

  if (warningActive.value || aiAlertActive.value) {
    lightAccum += dt * 1000
    if (lightAccum >= 380) {
      lightAccum = 0
      lightPhase.value = !lightPhase.value
    }
    if (alertSoundEnabled.value) {
      bellAccum += dt * 1000
      const isUrgent = aiAlertActive.value || emergencyOverride.value
      const intervalMs = isUrgent ? 700 : 680
      if (bellAccum >= intervalMs) {
        bellAccum = 0
        if (isUrgent) {
          playAlert()
        } else {
          playBell()
        }
      }
    } else {
      bellAccum = 0
    }
  } else {
    lightAccum = 0
    bellAccum = 0
    lightPhase.value = false
  }

  evaluateTransitions()
}

const needsLoop = () =>
  trainActive.value ||
  emergencyOverride.value ||
  aiAlertActive.value ||
  Math.abs((gateShouldClose.value ? 90 : 0) - gateAngle.value) > 0.2

const stopLoop = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  if (reducedTimer !== null) {
    clearInterval(reducedTimer)
    reducedTimer = null
  }
  lastTs = 0
}

const loop = (ts) => {
  if (!lastTs) lastTs = ts
  const dt = Math.min(0.05, (ts - lastTs) / 1000)
  lastTs = ts
  stepSimulation(dt)
  if (needsLoop()) {
    rafId = requestAnimationFrame(loop)
  } else {
    rafId = null
    lastTs = 0
  }
}

const ensureLoop = () => {
  if (reducedMotion) {
    if (!needsLoop() || reducedTimer !== null) return
    reducedTimer = setInterval(() => {
      stepSimulation(0.25)
      if (!needsLoop()) stopLoop()
    }, 250)
    return
  }
  if (rafId === null && needsLoop()) {
    lastTs = 0
    rafId = requestAnimationFrame(loop)
  }
}

const dispatchTrain = () => {
  playClick()
  if (trainActive.value) return
  trainActive.value = true
  trainProgress.value = -16
  pushLog(`DISPATCH TRAIN: speed=${trainSpeedKmh.value} km/h`, 'info')
  if (alertSoundEnabled.value) playBell()
  ensureLoop()
}

const toggleObstacle = () => {
  playClick()
  obstacleEnabled.value = !obstacleEnabled.value
  if (obstacleEnabled.value) {
    pushLog('AI_CAM SIM: stalled vehicle placed on crossing', 'amber')
  } else {
    pushLog('AI_CAM SIM: vehicle removed from crossing', 'info')
  }
  evaluateTransitions()
  ensureLoop()
}

const toggleEmergency = () => {
  playClick()
  emergencyOverride.value = !emergencyOverride.value
  if (emergencyOverride.value && alertSoundEnabled.value) {
    playAlert()
  }
  pushLog(
    emergencyOverride.value
      ? 'EMERGENCY_OVERRIDE: manual lock ENGAGED'
      : 'EMERGENCY_OVERRIDE: manual lock RELEASED',
    emergencyOverride.value ? 'error' : 'success'
  )
  evaluateTransitions()
  ensureLoop()
}

const handleBellToggle = () => {
  toggleAlertSound()
  pushLog(`BUZZER AUDIO: ${alertSoundEnabled.value ? 'ON (Nyaring)' : 'MUTED'}`, 'info')
  ensureLoop()
}

const resetSimulation = () => {
  playClick()
  stopLoop()
  trainActive.value = false
  trainProgress.value = -18
  obstacleEnabled.value = false
  emergencyOverride.value = false
  gateAngle.value = 0
  lightPhase.value = false
  prevSensorA = false
  prevSensorB = false
  prevGateClosed = false
  prevAiAlert = false
  pushLog('SYSTEM RESET: Arduino UNO + AI_CAM standby', 'info')
}

const clearLogs = () => {
  playClick()
  serialLogs.value = []
}

onMounted(() => {
  reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  startEpoch = Date.now()
  pushLog('BOOT SafeRail v1.0 (WFK ICT Volunteer 2026)', 'info')
  pushLog('INIT HC-SR04 A, IR B, Servo D9, AI_CAM OK', 'success')
})

onUnmounted(() => {
  stopLoop()
})
</script>

<template>
  <div class="saferail-lab">
    <div class="sr-stage-col">
      <div class="sr-canvas-wrap">
        <svg
          class="sr-schematic"
          viewBox="0 0 640 240"
          role="img"
          aria-label="Skema interaktif perlintasan kereta api pintar SafeRail berbasis Arduino dan AI"
        >
          <defs>
            <pattern id="sr-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                stroke-width="0.6"
                opacity="0.14"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="640" height="240" class="sr-bg" />
          <rect x="0" y="0" width="640" height="240" fill="url(#sr-grid)" class="sr-grid-ink" />

          <!-- Vertical Road -->
          <rect x="272" y="0" width="96" height="240" class="sr-road" />
          <line x1="274" y1="0" x2="274" y2="240" class="sr-road-edge" />
          <line x1="366" y1="0" x2="366" y2="240" class="sr-road-edge" />
          <line x1="320" y1="8" x2="320" y2="92" class="sr-road-dash" />
          <line x1="320" y1="158" x2="320" y2="232" class="sr-road-dash" />

          <!-- Crossing Hazard Box -->
          <rect
            x="276"
            y="104"
            width="88"
            height="42"
            rx="3"
            fill="none"
            class="sr-cross-zone"
          />

          <!-- Railway Sleepers -->
          <g class="sr-sleepers">
            <rect v-for="n in 32" :key="n" :x="(n - 1) * 20 + 4" y="109" width="6" height="32" rx="1" />
          </g>

          <!-- Steel Rails -->
          <line x1="0" y1="115" x2="640" y2="115" class="sr-rail" />
          <line x1="0" y1="135" x2="640" y2="135" class="sr-rail" />

          <!-- Sensor A (Approach) -->
          <g transform="translate(116 176)">
            <circle
              cx="0"
              cy="0"
              r="11"
              :class="['sr-sensor-ring', { active: sensorATriggered }]"
            />
            <circle cx="0" cy="0" r="4.5" :class="['sr-sensor-dot', { active: sensorATriggered }]" />
            <line x1="0" y1="-11" x2="0" y2="-36" class="sr-sensor-wire" />
            <text x="0" y="25" text-anchor="middle" class="sr-svg-label">HC-SR04 A</text>
          </g>

          <!-- Sensor B (Exit) -->
          <g transform="translate(524 176)">
            <circle
              cx="0"
              cy="0"
              r="11"
              :class="['sr-sensor-ring', { active: sensorBTriggered }]"
            />
            <circle cx="0" cy="0" r="4.5" :class="['sr-sensor-dot', { active: sensorBTriggered }]" />
            <line x1="0" y1="-11" x2="0" y2="-36" class="sr-sensor-wire" />
            <text x="0" y="25" text-anchor="middle" class="sr-svg-label">IR SENSOR B</text>
          </g>

          <!-- AI Camera Marker -->
          <g transform="translate(320 42)">
            <rect x="-46" y="-12" width="92" height="22" rx="5" class="sr-cam-pill" />
            <text x="0" y="3" text-anchor="middle" :class="['sr-svg-label', { alert: aiAlertActive }]">
              {{ aiAlertActive ? 'AI_CAM: ALERT' : 'AI_CAM: OK' }}
            </text>
            <line
              x1="0"
              y1="10"
              x2="0"
              y2="62"
              :class="['sr-cam-beam', { alert: aiAlertActive }]"
            />
          </g>

          <!-- Obstacle Vehicle Box (AI Vision Detection) -->
          <g v-if="obstacleEnabled" transform="translate(298 111)">
            <rect x="-5" y="-5" width="54" height="38" rx="4" class="sr-ai-bbox" />
            <rect x="2" y="4" width="40" height="20" rx="5" class="sr-car-body" />
            <rect x="10" y="7" width="22" height="14" rx="2" class="sr-car-roof" />
            <text x="22" y="-10" text-anchor="middle" class="sr-bbox-label">
              VEHICLE 96%
            </text>
          </g>

          <!-- Commuter Train -->
          <g :transform="`translate(${trainSvgX} 107)`">
            <rect x="0" y="0" width="112" height="36" rx="7" class="sr-train-body" />
            <rect x="6" y="6" width="18" height="12" rx="2" class="sr-train-win" />
            <rect x="29" y="6" width="18" height="12" rx="2" class="sr-train-win" />
            <rect x="52" y="6" width="18" height="12" rx="2" class="sr-train-win" />
            <rect x="75" y="6" width="20" height="12" rx="2" class="sr-train-win" />
            <rect x="100" y="8" width="6" height="6" rx="2" class="sr-train-lamp" />
            <rect x="100" y="22" width="6" height="6" rx="2" class="sr-train-lamp" />
            <line x1="12" y1="29" x2="96" y2="29" class="sr-train-stripe" />
          </g>

          <!-- Left Crossing Post & Servo Barrier -->
          <g>
            <rect x="252" y="96" width="12" height="16" rx="2" class="sr-post" />
            <g :transform="leftArmTransform">
              <rect x="258" y="101" width="60" height="6" rx="2" class="sr-gate-arm" />
              <rect x="272" y="101" width="10" height="6" class="sr-gate-stripe" />
              <rect x="294" y="101" width="10" height="6" class="sr-gate-stripe" />
            </g>
            <circle cx="258" cy="104" r="4" class="sr-pivot" />
            <circle
              cx="250"
              cy="88"
              r="5.5"
              :class="['sr-signal-lamp', { lit: warningActive && lightPhase, alert: aiAlertActive }]"
            />
            <circle
              cx="266"
              cy="88"
              r="5.5"
              :class="['sr-signal-lamp', { lit: warningActive && !lightPhase, alert: aiAlertActive }]"
            />
          </g>

          <!-- Right Crossing Post & Servo Barrier -->
          <g>
            <rect x="376" y="138" width="12" height="16" rx="2" class="sr-post" />
            <g :transform="rightArmTransform">
              <rect x="322" y="143" width="60" height="6" rx="2" class="sr-gate-arm" />
              <rect x="334" y="143" width="10" height="6" class="sr-gate-stripe" />
              <rect x="356" y="143" width="10" height="6" class="sr-gate-stripe" />
            </g>
            <circle cx="382" cy="146" r="4" class="sr-pivot" />
            <circle
              cx="374"
              cy="163"
              r="5.5"
              :class="['sr-signal-lamp', { lit: warningActive && !lightPhase, alert: aiAlertActive }]"
            />
            <circle
              cx="390"
              cy="163"
              r="5.5"
              :class="['sr-signal-lamp', { lit: warningActive && lightPhase, alert: aiAlertActive }]"
            />
          </g>

          <text x="16" y="24" class="sr-svg-title">SAFERAIL SCHEMATIC · ARDUINO + AI VISION</text>
          <text x="624" y="24" text-anchor="end" class="sr-svg-title">
            GATE {{ Math.round(gateAngle) }}°
          </text>
        </svg>
      </div>

      <div class="sr-telemetry" aria-live="polite">
        <div class="sr-metric">
          <span class="sr-metric-label">Status</span>
          <span :class="['sr-metric-val', 'mono', 'tone-' + systemStatus.tone]">
            {{ systemStatus.label }}
          </span>
        </div>
        <div class="sr-metric">
          <span class="sr-metric-label">Sensor Jarak</span>
          <span class="sr-metric-val mono">{{ sensorDistanceCm }} cm</span>
        </div>
        <div class="sr-metric">
          <span class="sr-metric-label">Servo Palang</span>
          <span class="sr-metric-val mono">{{ Math.round(gateAngle) }}°</span>
        </div>
        <div class="sr-metric">
          <span class="sr-metric-label">AI Vision</span>
          <span :class="['sr-metric-val', 'mono', aiAlertActive ? 'tone-error' : 'tone-success']">
            {{ aiAlertActive ? 'Penghalang (96%)' : 'Jalur Bersih' }}
          </span>
        </div>
      </div>
    </div>

    <div class="sr-control-col">
      <div class="sr-controls-card">
        <div class="sr-btn-row">
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="trainActive"
            @click="dispatchTrain"
          >
            <Play :size="14" :stroke-width="1.75" aria-hidden="true" />
            <span>{{ trainActive ? 'Kereta Melintas' : 'Kirim Kereta' }}</span>
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            @click="resetSimulation"
          >
            <RotateCcw :size="14" :stroke-width="1.6" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div class="sr-toggle-row">
          <button
            type="button"
            :class="['sr-chip-btn', { active: obstacleEnabled, danger: obstacleEnabled }]"
            :aria-pressed="obstacleEnabled"
            @click="toggleObstacle"
          >
            <TriangleAlert :size="14" :stroke-width="1.6" aria-hidden="true" />
            <span>AI Penghalang</span>
          </button>

          <button
            type="button"
            :class="['sr-chip-btn', { active: emergencyOverride, danger: emergencyOverride }]"
            :aria-pressed="emergencyOverride"
            @click="toggleEmergency"
          >
            <ShieldAlert :size="14" :stroke-width="1.6" aria-hidden="true" />
            <span>Emergency</span>
          </button>

          <button
            type="button"
            :class="['sr-chip-btn', { active: alertSoundEnabled }]"
            :aria-pressed="alertSoundEnabled"
            @click="handleBellToggle"
          >
            <Volume2 v-if="alertSoundEnabled" :size="14" :stroke-width="1.6" aria-hidden="true" />
            <VolumeX v-else :size="14" :stroke-width="1.6" aria-hidden="true" />
            <span>Bel: {{ alertSoundEnabled ? 'On' : 'Off' }}</span>
          </button>
        </div>

        <label class="sr-slider-wrap">
          <span class="sr-slider-head">
            <span>Kecepatan Kereta</span>
            <span class="mono sr-slider-val">{{ trainSpeedKmh }} km/h</span>
          </span>
          <input
            v-model.number="trainSpeedKmh"
            type="range"
            min="60"
            max="140"
            step="5"
            class="sr-range"
          />
        </label>
      </div>

      <div class="sr-serial">
        <div class="sr-serial-head">
          <span class="sr-serial-title mono">
            <Cpu :size="13" :stroke-width="1.6" aria-hidden="true" />
            <span>Arduino Serial Monitor (9600 baud)</span>
          </span>
          <button
            type="button"
            class="sr-clear-btn"
            aria-label="Bersihkan log serial monitor"
            title="Bersihkan log"
            @click="clearLogs"
          >
            <Trash2 :size="13" :stroke-width="1.6" aria-hidden="true" />
          </button>
        </div>
        <div ref="logBoxRef" class="sr-serial-body mono" role="log" aria-live="polite">
          <p
            v-for="entry in serialLogs"
            :key="entry.id"
            :class="['sr-log-line', 'tone-' + entry.tone]"
          >
            <span class="sr-log-ts">[{{ entry.ts }}]</span>
            <span>{{ entry.msg }}</span>
          </p>
          <p v-if="serialLogs.length === 0" class="sr-log-empty">
            Log kosong. Tekan Kirim Kereta untuk melihat aliran sensor.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.saferail-lab {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 860px) {
  .saferail-lab {
    grid-template-columns: 1.25fr 0.75fr;
    align-items: start;
  }
}

.sr-stage-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.sr-canvas-wrap {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--bg-body);
}

.sr-schematic {
  display: block;
  width: 100%;
  height: auto;
}

.sr-bg {
  fill: var(--bg-body);
}

.sr-grid-ink {
  color: var(--border-strong);
}

.sr-road {
  fill: color-mix(in srgb, var(--bg-raised) 86%, var(--bg-body));
}

.sr-road-edge {
  stroke: var(--border-strong);
  stroke-width: 1.5;
}

.sr-road-dash {
  stroke: var(--text-muted);
  stroke-width: 2;
  stroke-dasharray: 8 8;
  opacity: 0.6;
}

.sr-cross-zone {
  stroke: color-mix(in srgb, var(--accent-amber) 55%, transparent);
  stroke-width: 1.2;
  stroke-dasharray: 4 3;
}

.sr-sleepers rect {
  fill: color-mix(in srgb, var(--text-muted) 42%, transparent);
}

.sr-rail {
  stroke: var(--text-secondary);
  stroke-width: 2.5;
}

.sr-sensor-ring {
  fill: var(--bg-surface);
  stroke: var(--border-strong);
  stroke-width: 1.6;
  transition: stroke var(--dur-fast) var(--ease-out);
}

.sr-sensor-ring.active {
  stroke: var(--accent);
}

.sr-sensor-dot {
  fill: var(--text-muted);
  transition: fill var(--dur-fast) var(--ease-out);
}

.sr-sensor-dot.active {
  fill: var(--accent);
}

.sr-sensor-wire {
  stroke: var(--border-strong);
  stroke-width: 1.2;
  stroke-dasharray: 3 3;
}

.sr-cam-pill {
  fill: var(--bg-surface);
  stroke: var(--border-strong);
  stroke-width: 1.2;
}

.sr-cam-beam {
  stroke: color-mix(in srgb, var(--accent) 40%, transparent);
  stroke-width: 1.2;
  stroke-dasharray: 4 4;
}

.sr-cam-beam.alert {
  stroke: var(--error);
}

.sr-ai-bbox {
  fill: color-mix(in srgb, var(--error) 10%, transparent);
  stroke: var(--error);
  stroke-width: 1.6;
  stroke-dasharray: 5 3;
}

.sr-car-body {
  fill: var(--text-secondary);
}

.sr-car-roof {
  fill: var(--bg-surface);
}

.sr-bbox-label {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 500;
  fill: var(--error);
}

.sr-train-body {
  fill: var(--accent);
}

.sr-train-win {
  fill: var(--bg-body);
  opacity: 0.88;
}

.sr-train-lamp {
  fill: var(--accent-amber);
}

.sr-train-stripe {
  stroke: var(--accent-contrast);
  stroke-width: 2;
  opacity: 0.72;
}

.sr-post {
  fill: var(--text-secondary);
}

.sr-gate-arm {
  fill: #e2e8f0;
  stroke: #475569;
  stroke-width: 0.8;
}

.sr-gate-stripe {
  fill: var(--error);
}

.sr-pivot {
  fill: var(--accent-amber);
  stroke: var(--bg-body);
  stroke-width: 1.4;
}

.sr-signal-lamp {
  fill: var(--bg-raised);
  stroke: var(--border-strong);
  stroke-width: 1.2;
  transition: fill var(--dur-fast) var(--ease-out);
}

.sr-signal-lamp.lit {
  fill: var(--accent-amber);
  stroke: var(--accent-amber);
}

.sr-signal-lamp.lit.alert {
  fill: var(--error);
  stroke: var(--error);
}

.sr-svg-title {
  font-family: var(--font-mono);
  font-size: 10px;
  fill: var(--text-muted);
}

.sr-svg-label {
  font-family: var(--font-mono);
  font-size: 9.5px;
  fill: var(--text-secondary);
}

.sr-svg-label.alert {
  fill: var(--error);
}

.sr-telemetry {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (min-width: 560px) {
  .sr-telemetry {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.sr-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
}

.sr-metric-label {
  font-size: 11px;
  color: var(--text-muted);
}

.sr-metric-val {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
}

.tone-success {
  color: var(--success);
}

.tone-amber {
  color: var(--accent-amber);
}

.tone-error {
  color: var(--error);
}

.tone-info {
  color: var(--text-secondary);
}

.sr-control-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.sr-controls-card {
  padding: 14px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sr-btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sr-toggle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sr-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .sr-chip-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.sr-chip-btn.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.sr-chip-btn.active.danger {
  background-color: var(--error-bg);
  border-color: color-mix(in srgb, var(--error) 46%, transparent);
  color: var(--error);
}

.sr-slider-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.sr-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sr-slider-val {
  color: var(--text-primary);
}

.sr-range {
  width: 100%;
  accent-color: var(--accent);
}

.sr-serial {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--bg-body);
}

.sr-serial-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background-color: var(--bg-raised);
  border-bottom: 1px solid var(--border-hairline);
}

.sr-serial-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.sr-clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .sr-clear-btn:hover {
    color: var(--text-primary);
  }
}

.sr-serial-body {
  height: 150px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
  line-height: 1.45;
}

.sr-log-line {
  display: flex;
  gap: 6px;
  overflow-wrap: anywhere;
}

.sr-log-ts {
  color: var(--text-muted);
  flex-shrink: 0;
}

.sr-log-empty {
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .sr-sensor-ring,
  .sr-sensor-dot,
  .sr-signal-lamp {
    transition-duration: 1ms;
  }
}
</style>
