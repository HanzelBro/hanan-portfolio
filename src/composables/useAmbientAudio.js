import { ref, computed } from 'vue'
import { onAlertTrigger } from './useSound.js'

export const LOFI_TRACKS = [
  {
    id: 'midnight',
    title: 'Midnight Study',
    subtitle: '74 BPM · Warm Rhodes',
    bpm: 74,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [130.81, 196.0, 246.94, 329.63] // Cmaj7
    ],
    melody: [523.25, 587.33, 659.25, 783.99, 880.0],
    kickSteps: [0, 5],
    snareSteps: [2, 6],
    hatSteps: [0, 1, 2, 3, 4, 5, 6, 7],
    rainFloor: 0.012
  },
  {
    id: 'sambas',
    title: 'Sambas Rain Lo-Fi',
    subtitle: '70 BPM · Rain & EP',
    bpm: 70,
    chords: [
      [220.0, 261.63, 329.63, 493.88], // Am9
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 174.61, 220.0, 329.63], // Dm9
      [164.81, 207.65, 246.94, 293.66] // E7
    ],
    melody: [440.0, 523.25, 587.33, 659.25, 783.99],
    kickSteps: [0, 4],
    snareSteps: [2, 6],
    hatSteps: [1, 3, 5, 7],
    rainFloor: 0.036
  },
  {
    id: 'coffee',
    title: 'Coffee Break',
    subtitle: '82 BPM · Chillhop',
    bpm: 82,
    chords: [
      [146.83, 185.0, 220.0, 277.18], // Dmaj7
      [123.47, 146.83, 185.0, 220.0], // Bm7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [110.0, 164.81, 196.0, 246.94] // A9
    ],
    melody: [587.33, 659.25, 739.99, 880.0, 987.77],
    kickSteps: [0, 3, 5],
    snareSteps: [2, 6],
    hatSteps: [0, 1, 2, 3, 4, 5, 6, 7],
    rainFloor: 0.01
  },
  {
    id: 'deploy',
    title: 'Late Night Deploy',
    subtitle: '76 BPM · Deep Tape',
    bpm: 76,
    chords: [
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [110.0, 164.81, 196.0, 261.63], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 329.63] // G6
    ],
    melody: [392.0, 440.0, 523.25, 659.25, 783.99],
    kickSteps: [0, 5],
    snareSteps: [2, 6],
    hatSteps: [0, 2, 4, 5, 6, 7],
    rainFloor: 0.018
  }
]

export const AMBIENT_PRESETS = LOFI_TRACKS

const TRACK_STORAGE_KEY = 'portfolio-ambient-track'
const VOLUME_STORAGE_KEY = 'portfolio-ambient-vol'
const DEFAULT_VOLUME = 0.34
const MASTER_SCALE = 0.28
const BARS_PER_TRACK = 8

const clampVolume = (val) => {
  const num = Number(val)
  if (!Number.isFinite(num)) return DEFAULT_VOLUME
  return Math.min(1, Math.max(0.05, num))
}

const isValidTrack = (id) => LOFI_TRACKS.some((t) => t.id === id)

const readStoredTrack = () => {
  if (typeof window === 'undefined') return 'midnight'
  try {
    const raw = window.localStorage.getItem(TRACK_STORAGE_KEY)
    return isValidTrack(raw) ? raw : 'midnight'
  } catch {
    return 'midnight'
  }
}

const readStoredVolume = () => {
  if (typeof window === 'undefined') return DEFAULT_VOLUME
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY)
    if (raw === null) return DEFAULT_VOLUME
    return clampVolume(raw)
  } catch {
    return DEFAULT_VOLUME
  }
}

const persistTrack = (id) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(TRACK_STORAGE_KEY, id)
  } catch {
    // Ignore storage access errors
  }
}

const persistVolume = (vol) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(VOLUME_STORAGE_KEY, String(vol))
  } catch {
    // Ignore storage access errors
  }
}

const ambientPlaying = ref(false)
const currentTrackId = ref(readStoredTrack())
const ambientVolume = ref(readStoredVolume())

const currentTrack = computed(
  () => LOFI_TRACKS.find((t) => t.id === currentTrackId.value) || LOFI_TRACKS[0]
)

let audioCtx = null
let masterGain = null
let duckGain = null
let warmFilter = null
let vinylBuffer = null
let drumNoiseBuffer = null
let barTimer = null
let stopCleanupTimer = null
let duckRestoreTimer = null
let activeNodes = []
let sessionId = 0
let alertHookRegistered = false

const createNoiseBuffer = (ctx, seconds, mode = 'pink') => {
  const sampleRate = ctx.sampleRate
  const length = Math.max(1, Math.floor(sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)

  if (mode === 'white') {
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    b0 = 0.997 * b0 + white * 0.029
    b1 = 0.985 * b1 + white * 0.032
    b2 = 0.95 * b2 + white * 0.048
    data[i] = (b0 + b1 + b2 + white * 0.08) * 1.4
  }
  return buffer
}

const getAudioContext = () => {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctx()
      warmFilter = audioCtx.createBiquadFilter()
      warmFilter.type = 'lowpass'
      warmFilter.frequency.value = 2100
      warmFilter.Q.value = 0.7

      duckGain = audioCtx.createGain()
      duckGain.gain.value = 1

      masterGain = audioCtx.createGain()
      masterGain.gain.value = 0.0001

      warmFilter.connect(duckGain)
      duckGain.connect(masterGain)
      masterGain.connect(audioCtx.destination)

      vinylBuffer = createNoiseBuffer(audioCtx, 3, 'pink')
      drumNoiseBuffer = createNoiseBuffer(audioCtx, 0.15, 'white')
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

const trackNode = (node) => {
  activeNodes.push(node)
  return node
}

const cleanupActiveNodes = () => {
  const nodes = activeNodes
  activeNodes = []
  for (const node of nodes) {
    try {
      if (typeof node.stop === 'function') node.stop()
    } catch {
      // Ignore already stopped sources
    }
    try {
      if (typeof node.disconnect === 'function') node.disconnect()
    } catch {
      // Ignore already disconnected nodes
    }
  }
}

const safeDisconnect = (...nodes) => {
  for (const n of nodes) {
    try {
      n.disconnect()
    } catch {
      // Ignore disconnect errors
    }
  }
}

const scheduleKick = (ctx, destination, time) => {
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(115, time)
  osc.frequency.exponentialRampToValueAtTime(44, time + 0.11)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(220, time)

  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.linearRampToValueAtTime(0.16, time + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  osc.start(time)
  osc.stop(time + 0.18)
  osc.onended = () => safeDisconnect(osc, filter, gain)
}

const scheduleSnare = (ctx, destination, time) => {
  if (drumNoiseBuffer) {
    const src = ctx.createBufferSource()
    src.buffer = drumNoiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1650, time)
    filter.Q.setValueAtTime(1.1, time)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.055, time + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    src.start(time)
    src.stop(time + 0.09)
    src.onended = () => safeDisconnect(src, filter, gain)
  }

  const body = ctx.createOscillator()
  const bodyGain = ctx.createGain()
  body.type = 'triangle'
  body.frequency.setValueAtTime(215, time)
  body.frequency.exponentialRampToValueAtTime(135, time + 0.04)
  bodyGain.gain.setValueAtTime(0.0001, time)
  bodyGain.gain.linearRampToValueAtTime(0.032, time + 0.003)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)

  body.connect(bodyGain)
  bodyGain.connect(destination)
  body.start(time)
  body.stop(time + 0.06)
  body.onended = () => safeDisconnect(body, bodyGain)
}

const scheduleHat = (ctx, destination, time, isOffbeat) => {
  if (!drumNoiseBuffer) return
  const src = ctx.createBufferSource()
  src.buffer = drumNoiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(6400, time)
  const gain = ctx.createGain()
  const peak = isOffbeat ? 0.014 : 0.01
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.linearRampToValueAtTime(peak, time + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(destination)
  src.start(time)
  src.stop(time + 0.04)
  src.onended = () => safeDisconnect(src, filter, gain)
}

const scheduleBar = (ctx, destination, track, barIndex) => {
  const barDurationSec = (60 / track.bpm) * 4
  const stepSec = barDurationSec / 8
  const baseTime = ctx.currentTime + 0.025
  const chord = track.chords[barIndex % track.chords.length]

  // Warm Rhodes chord
  const chordAttack = 0.08
  const chordEnd = baseTime + barDurationSec * 0.96
  chord.forEach((freq, idx) => {
    const start = baseTime + idx * 0.02

    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)
    env.gain.setValueAtTime(0.0001, start)
    env.gain.linearRampToValueAtTime(0.085, start + chordAttack)
    env.gain.exponentialRampToValueAtTime(0.0001, chordEnd)
    osc.connect(env)
    env.connect(destination)
    osc.start(start)
    osc.stop(chordEnd + 0.04)
    osc.onended = () => safeDisconnect(osc, env)

    const harm = ctx.createOscillator()
    const harmEnv = ctx.createGain()
    harm.type = 'triangle'
    harm.frequency.setValueAtTime(freq * 2, start)
    harm.detune.setValueAtTime(idx % 2 === 0 ? 3 : -3, start)
    harmEnv.gain.setValueAtTime(0.0001, start)
    harmEnv.gain.linearRampToValueAtTime(0.011, start + chordAttack + 0.02)
    harmEnv.gain.exponentialRampToValueAtTime(0.0001, Math.max(start + 0.25, chordEnd - 0.28))
    harm.connect(harmEnv)
    harmEnv.connect(destination)
    harm.start(start)
    harm.stop(chordEnd + 0.04)
    harm.onended = () => safeDisconnect(harm, harmEnv)
  })

  // Gentle sub-bass
  const rawRoot = chord[0]
  const bassFreq = rawRoot / 2 < 65 ? rawRoot : rawRoot / 2
  const bassOsc = ctx.createOscillator()
  const bassEnv = ctx.createGain()
  bassOsc.type = 'sine'
  bassOsc.frequency.setValueAtTime(bassFreq, baseTime)
  bassEnv.gain.setValueAtTime(0.0001, baseTime)
  bassEnv.gain.linearRampToValueAtTime(0.05, baseTime + 0.06)
  bassEnv.gain.exponentialRampToValueAtTime(0.0001, chordEnd)
  bassOsc.connect(bassEnv)
  bassEnv.connect(destination)
  bassOsc.start(baseTime)
  bassOsc.stop(chordEnd + 0.04)
  bassOsc.onended = () => safeDisconnect(bassOsc, bassEnv)

  // Soft lo-fi drums (8 eighth-note steps per bar)
  for (let step = 0; step < 8; step += 1) {
    const swing = step % 2 === 1 ? 0.012 : 0
    const stepTime = baseTime + step * stepSec + swing
    if (track.kickSteps.includes(step)) {
      scheduleKick(ctx, destination, stepTime)
    }
    if (track.snareSteps.includes(step)) {
      scheduleSnare(ctx, destination, stepTime)
    }
    if (track.hatSteps.includes(step)) {
      scheduleHat(ctx, destination, stepTime, step % 2 === 1)
    }
  }

  // Sparse pentatonic melody accents (2 notes per bar)
  const melodySteps = barIndex % 2 === 0 ? [3, 6] : [3, 5]
  melodySteps.forEach((mStep, mIdx) => {
    const noteFreq = track.melody[(barIndex * 2 + mIdx) % track.melody.length]
    const noteStart = baseTime + mStep * stepSec
    const noteEnd = noteStart + 0.75
    const melOsc = ctx.createOscillator()
    const melEnv = ctx.createGain()
    melOsc.type = 'sine'
    melOsc.frequency.setValueAtTime(noteFreq, noteStart)
    melEnv.gain.setValueAtTime(0.0001, noteStart)
    melEnv.gain.linearRampToValueAtTime(0.028, noteStart + 0.03)
    melEnv.gain.exponentialRampToValueAtTime(0.0001, noteEnd)
    melOsc.connect(melEnv)
    melEnv.connect(destination)
    melOsc.start(noteStart)
    melOsc.stop(noteEnd + 0.04)
    melOsc.onended = () => safeDisconnect(melOsc, melEnv)
  })
}

const buildTrackEngine = (ctx, destination, track, currentSession) => {
  if (vinylBuffer && track.rainFloor > 0) {
    const noiseSrc = trackNode(ctx.createBufferSource())
    noiseSrc.buffer = vinylBuffer
    noiseSrc.loop = true

    const noiseFilter = trackNode(ctx.createBiquadFilter())
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 950
    noiseFilter.Q.value = 0.85

    const noiseGain = trackNode(ctx.createGain())
    noiseGain.gain.value = track.rainFloor

    noiseSrc.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(destination)
    noiseSrc.start()
  }

  const barDurationMs = Math.round((60 / track.bpm) * 4 * 1000)
  let barsPlayed = 0

  scheduleBar(ctx, destination, track, barsPlayed)
  barsPlayed += 1

  barTimer = window.setInterval(() => {
    if (sessionId !== currentSession || !ambientPlaying.value) return
    if (barsPlayed >= BARS_PER_TRACK) {
      nextTrack({ fromAuto: true })
      return
    }
    scheduleBar(ctx, destination, track, barsPlayed)
    barsPlayed += 1
  }, barDurationMs)
}

const duckAmbient = (durationMs = 750) => {
  if (!ambientPlaying.value || !audioCtx || !duckGain) return
  try {
    const now = audioCtx.currentTime
    duckGain.gain.cancelScheduledValues(now)
    duckGain.gain.setValueAtTime(Math.max(0.05, duckGain.gain.value), now)
    duckGain.gain.linearRampToValueAtTime(0.18, now + 0.04)

    if (duckRestoreTimer) clearTimeout(duckRestoreTimer)
    duckRestoreTimer = window.setTimeout(() => {
      duckRestoreTimer = null
      if (!audioCtx || !duckGain) return
      try {
        const t = audioCtx.currentTime
        duckGain.gain.cancelScheduledValues(t)
        duckGain.gain.setValueAtTime(Math.max(0.05, duckGain.gain.value), t)
        duckGain.gain.linearRampToValueAtTime(1, t + 0.24)
      } catch {
        // Ignore Web Audio runtime errors
      }
    }, durationMs)
  } catch {
    // Ignore Web Audio runtime errors
  }
}

const ensureAlertHook = () => {
  if (alertHookRegistered) return
  alertHookRegistered = true
  onAlertTrigger(() => duckAmbient(750))
}

const stopAmbient = () => {
  sessionId += 1
  const currentSession = sessionId
  ambientPlaying.value = false

  if (barTimer) {
    clearInterval(barTimer)
    barTimer = null
  }
  if (stopCleanupTimer) {
    clearTimeout(stopCleanupTimer)
    stopCleanupTimer = null
  }

  if (!audioCtx || !masterGain) {
    cleanupActiveNodes()
    return
  }

  try {
    const now = audioCtx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now)
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
  } catch {
    // Ignore Web Audio runtime errors
  }

  stopCleanupTimer = window.setTimeout(() => {
    stopCleanupTimer = null
    if (sessionId !== currentSession) return
    cleanupActiveNodes()
  }, 270)
}

const startAmbient = (trackOverride = null) => {
  ensureAlertHook()
  if (trackOverride && isValidTrack(trackOverride)) {
    currentTrackId.value = trackOverride
    persistTrack(trackOverride)
  }

  const ctx = getAudioContext()
  if (!ctx || !warmFilter || !masterGain || !duckGain) return

  if (barTimer) {
    clearInterval(barTimer)
    barTimer = null
  }
  if (stopCleanupTimer) {
    clearTimeout(stopCleanupTimer)
    stopCleanupTimer = null
  }
  cleanupActiveNodes()

  sessionId += 1
  const currentSession = sessionId
  ambientPlaying.value = true

  try {
    const now = ctx.currentTime
    duckGain.gain.cancelScheduledValues(now)
    duckGain.gain.setValueAtTime(1, now)
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(0.0001, now)
    masterGain.gain.linearRampToValueAtTime(MASTER_SCALE * ambientVolume.value, now + 0.28)
  } catch {
    // Ignore Web Audio runtime errors
  }

  buildTrackEngine(ctx, warmFilter, currentTrack.value, currentSession)
}

const toggleAmbient = () => {
  if (ambientPlaying.value) {
    stopAmbient()
  } else {
    startAmbient()
  }
}

const selectTrack = (id, { autoPlay = false } = {}) => {
  if (!isValidTrack(id)) return
  const changed = currentTrackId.value !== id
  currentTrackId.value = id
  persistTrack(id)
  if (autoPlay || (changed && ambientPlaying.value)) {
    startAmbient(id)
  }
}

const nextTrack = ({ fromAuto = false } = {}) => {
  const idx = LOFI_TRACKS.findIndex((t) => t.id === currentTrackId.value)
  const next = LOFI_TRACKS[(idx + 1) % LOFI_TRACKS.length]
  currentTrackId.value = next.id
  persistTrack(next.id)
  if (fromAuto || ambientPlaying.value) {
    startAmbient(next.id)
  }
}

const prevTrack = () => {
  const idx = LOFI_TRACKS.findIndex((t) => t.id === currentTrackId.value)
  const prev = LOFI_TRACKS[(idx - 1 + LOFI_TRACKS.length) % LOFI_TRACKS.length]
  currentTrackId.value = prev.id
  persistTrack(prev.id)
  if (ambientPlaying.value) {
    startAmbient(prev.id)
  }
}

const setAmbientVolume = (val) => {
  const next = clampVolume(val)
  ambientVolume.value = next
  persistVolume(next)
  if (ambientPlaying.value && audioCtx && masterGain) {
    try {
      const now = audioCtx.currentTime
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now)
      masterGain.gain.linearRampToValueAtTime(MASTER_SCALE * next, now + 0.08)
    } catch {
      // Ignore Web Audio runtime errors
    }
  }
}

export const useAmbientAudio = () => ({
  LOFI_TRACKS,
  AMBIENT_PRESETS,
  ambientPlaying,
  currentTrackId,
  ambientPreset: currentTrackId,
  currentTrack,
  ambientVolume,
  startAmbient,
  stopAmbient,
  toggleAmbient,
  selectTrack,
  setAmbientPreset: selectTrack,
  nextTrack,
  prevTrack,
  setAmbientVolume,
  duckAmbient
})
