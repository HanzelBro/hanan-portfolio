import { ref } from 'vue'

const STORAGE_KEY = 'portfolio-sound'

const readStoredSound = () => {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'on'
  } catch {
    return false
  }
}

const persistSound = (enabled) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    // Ignore storage access errors
  }
}

const soundEnabled = ref(readStoredSound())
const alertSoundEnabled = ref(true)
const alertListeners = new Set()

const notifyAlertListeners = () => {
  for (const cb of alertListeners) {
    try {
      cb()
    } catch {
      // Ignore listener errors
    }
  }
}

export const onAlertTrigger = (cb) => {
  if (typeof cb !== 'function') return () => {}
  alertListeners.add(cb)
  return () => {
    alertListeners.delete(cb)
  }
}

let audioCtx = null
let alertCompressor = null

const getAudioContext = () => {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctx()
      alertCompressor = null
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

const getAlertOutput = (ctx) => {
  if (!alertCompressor) {
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -12
    comp.knee.value = 10
    comp.ratio.value = 8
    comp.attack.value = 0.002
    comp.release.value = 0.12
    comp.connect(ctx.destination)
    alertCompressor = comp
  }
  return alertCompressor
}

const playTone = ({
  type = 'sine',
  startFreq = 440,
  endFreq = 440,
  duration = 0.04,
  gain = 0.03,
  delay = 0
}) => {
  if (!soundEnabled.value) return
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(startFreq, now)
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration)
    }

    amp.gain.setValueAtTime(0.0001, now)
    amp.gain.linearRampToValueAtTime(gain, now + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(amp)
    amp.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + duration + 0.01)
  } catch {
    // Ignore Web Audio runtime restrictions
  }
}

const playClick = () => {
  playTone({
    type: 'triangle',
    startFreq: 540,
    endFreq: 240,
    duration: 0.032,
    gain: 0.032
  })
}

const playToggle = (isOn = true) => {
  playTone({
    type: 'sine',
    startFreq: isOn ? 440 : 520,
    endFreq: isOn ? 660 : 340,
    duration: 0.05,
    gain: 0.032
  })
}

const playChirp = () => {
  playTone({
    type: 'sine',
    startFreq: 580,
    endFreq: 660,
    duration: 0.045,
    gain: 0.032,
    delay: 0
  })
  playTone({
    type: 'sine',
    startFreq: 790,
    endFreq: 860,
    duration: 0.06,
    gain: 0.035,
    delay: 0.05
  })
}

const playBell = ({ force = false } = {}) => {
  if (!force && !alertSoundEnabled.value) return
  const ctx = getAudioContext()
  if (!ctx) return
  notifyAlertListeners()

  try {
    const now = ctx.currentTime
    const output = getAlertOutput(ctx)
    const duration = 0.36
    const partials = [
      { type: 'triangle', freq: 1240, peak: 0.34, dur: duration },
      { type: 'sine', freq: 2480, peak: 0.22, dur: 0.32 },
      { type: 'triangle', freq: 3120, peak: 0.14, dur: 0.22 }
    ]

    for (const part of partials) {
      const osc = ctx.createOscillator()
      const amp = ctx.createGain()
      osc.type = part.type
      osc.frequency.setValueAtTime(part.freq, now)

      amp.gain.setValueAtTime(0.0001, now)
      amp.gain.linearRampToValueAtTime(part.peak, now + 0.004)
      amp.gain.exponentialRampToValueAtTime(0.0001, now + part.dur)

      osc.connect(amp)
      amp.connect(output)
      osc.start(now)
      osc.stop(now + part.dur + 0.015)
    }

    // Crisp metallic strike transient
    const strikeOsc = ctx.createOscillator()
    const strikeFilter = ctx.createBiquadFilter()
    const strikeAmp = ctx.createGain()
    strikeOsc.type = 'square'
    strikeOsc.frequency.setValueAtTime(3720, now)
    strikeFilter.type = 'bandpass'
    strikeFilter.frequency.setValueAtTime(3200, now)
    strikeFilter.Q.setValueAtTime(2.2, now)
    strikeAmp.gain.setValueAtTime(0.0001, now)
    strikeAmp.gain.linearRampToValueAtTime(0.12, now + 0.003)
    strikeAmp.gain.exponentialRampToValueAtTime(0.0001, now + 0.065)

    strikeOsc.connect(strikeFilter)
    strikeFilter.connect(strikeAmp)
    strikeAmp.connect(output)
    strikeOsc.start(now)
    strikeOsc.stop(now + 0.08)
  } catch {
    // Ignore Web Audio runtime restrictions
  }
}

const playAlert = ({ force = false } = {}) => {
  if (!force && !alertSoundEnabled.value) return
  const ctx = getAudioContext()
  if (!ctx) return
  notifyAlertListeners()

  try {
    const output = getAlertOutput(ctx)
    const offsets = [0, 0.15]
    const pulseDur = 0.115

    for (const offset of offsets) {
      const start = ctx.currentTime + offset
      const end = start + pulseDur

      // Sawtooth sweep through resonant bandpass
      const saw = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const sawAmp = ctx.createGain()
      saw.type = 'sawtooth'
      saw.frequency.setValueAtTime(1680, start)
      saw.frequency.linearRampToValueAtTime(2120, end)
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2200, start)
      filter.Q.setValueAtTime(1.4, start)
      sawAmp.gain.setValueAtTime(0.0001, start)
      sawAmp.gain.linearRampToValueAtTime(0.28, start + 0.005)
      sawAmp.gain.setValueAtTime(0.28, start + 0.095)
      sawAmp.gain.linearRampToValueAtTime(0.0001, end)

      saw.connect(filter)
      filter.connect(sawAmp)
      sawAmp.connect(output)
      saw.start(start)
      saw.stop(end + 0.01)

      // Piercing square piezo layer
      const sq = ctx.createOscillator()
      const sqAmp = ctx.createGain()
      sq.type = 'square'
      sq.frequency.setValueAtTime(1680, start)
      sq.frequency.linearRampToValueAtTime(2120, end)
      sqAmp.gain.setValueAtTime(0.0001, start)
      sqAmp.gain.linearRampToValueAtTime(0.16, start + 0.005)
      sqAmp.gain.setValueAtTime(0.16, start + 0.095)
      sqAmp.gain.linearRampToValueAtTime(0.0001, end)

      sq.connect(sqAmp)
      sqAmp.connect(output)
      sq.start(start)
      sq.stop(end + 0.01)
    }
  } catch {
    // Ignore Web Audio runtime restrictions
  }
}

const setSoundEnabled = (val, { playFeedback = true } = {}) => {
  const next = Boolean(val)
  soundEnabled.value = next
  persistSound(next)
  if (next && playFeedback) {
    playToggle(true)
  }
}

const toggleSound = () => {
  setSoundEnabled(!soundEnabled.value)
}

const setAlertSoundEnabled = (val, { playFeedback = true } = {}) => {
  const next = Boolean(val)
  alertSoundEnabled.value = next
  if (next && playFeedback) {
    playBell({ force: true })
  }
}

const toggleAlertSound = () => {
  setAlertSoundEnabled(!alertSoundEnabled.value)
}

export const useSound = () => ({
  soundEnabled,
  alertSoundEnabled,
  setSoundEnabled,
  toggleSound,
  setAlertSoundEnabled,
  toggleAlertSound,
  playClick,
  playToggle,
  playChirp,
  playBell,
  playAlert,
  onAlertTrigger
})
