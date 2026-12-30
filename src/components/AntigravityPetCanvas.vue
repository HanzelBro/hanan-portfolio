<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  character: {
    type: String,
    default: 'astro'
  },
  styleMode: {
    type: String,
    default: 'vector'
  },
  accessory: {
    type: String,
    default: 'none'
  },
  mood: {
    type: String,
    default: 'idle'
  },
  size: {
    type: Number,
    default: 84
  },
  jumpSignal: {
    type: Number,
    default: 0
  },
  interactive: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['pet'])

const canvasRef = ref(null)
const buttonRef = ref(null)

let rafId = null
let io = null
let isVisible = true
let isDocHidden = false
let reducedMotion = false
let offscreen = null
let offCtx = null

let lastTime = 0
let elapsed = 0
let jumpY = 0
let jumpVy = 0
let scaleX = 1
let scaleY = 1
let scaleVx = 0
let scaleVy = 0
let lookX = 0
let lookY = 0
let targetLookX = 0
let targetLookY = 0
let nextBlinkAt = 2.6
let blinkRemain = 0
const particles = []

const spawnParticles = () => {
  if (reducedMotion) return
  const colors = ['#14b8a6', '#f59e0b', '#5eead4']
  for (let i = 0; i < 6; i += 1) {
    const angle = (-Math.PI * 0.85) + (Math.PI * 0.7 * (i / 5)) + (Math.random() - 0.5) * 0.25
    const speed = 42 + Math.random() * 38
    particles.push({
      x: 50 + (Math.random() - 0.5) * 14,
      y: 36 + (Math.random() - 0.5) * 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: 3 + Math.random() * 2.5,
      life: 0.65 + Math.random() * 0.2,
      maxLife: 0.85,
      color: colors[i % colors.length]
    })
  }
}

const triggerSpringJump = () => {
  if (reducedMotion) {
    renderFrame(0)
    return
  }
  jumpVy = -190
  scaleX = 1.22
  scaleY = 0.78
  scaleVx = 0
  scaleVy = 0
  spawnParticles()
  ensureRunning()
}

const handleClick = () => {
  if (!props.interactive) return
  triggerSpringJump()
  emit('pet')
}

const handlePointerMove = (event) => {
  if (reducedMotion || event.pointerType !== 'mouse' || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const dx = event.clientX - cx
  const dy = event.clientY - cy
  const dist = Math.hypot(dx, dy) || 1
  const clamped = Math.min(1, dist / 260)
  targetLookX = (dx / dist) * 2.6 * clamped
  targetLookY = (dy / dist) * 2.0 * clamped
}

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

const drawHappyEye = (ctx, cx, cy, r, color) => {
  ctx.strokeStyle = color
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy + 1.5, r, Math.PI * 1.15, Math.PI * 1.85)
  ctx.stroke()
}

const drawVectorAccessory = (ctx, baseY) => {
  if (!props.accessory || props.accessory === 'none') return

  let eyeY = baseY - 4
  let topY = baseY - 24
  if (props.character === 'astro') {
    eyeY = baseY - 4.5
    topY = baseY - 27
  } else if (props.character === 'cat') {
    eyeY = baseY - 5
    topY = baseY - 24
  } else if (props.character === 'slime') {
    eyeY = baseY + 1
    topY = baseY - 26
  } else {
    eyeY = baseY - 4
    topY = baseY - 24
  }

  if (props.accessory === 'glasses') {
    const gx = lookX * 0.45
    const gy = lookY * 0.45
    const leftX = 40 + gx - 8
    const rightX = 60 + gx - 8
    const lensY = eyeY + gy - 5

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'
    ctx.strokeStyle = '#14b8a6'
    ctx.lineWidth = 1.8

    drawRoundedRect(ctx, leftX, lensY, 16, 10, 3)
    ctx.fill()
    ctx.stroke()

    drawRoundedRect(ctx, rightX, lensY, 16, 10, 3)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = '#14b8a6'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(48 + gx, lensY + 4)
    ctx.lineTo(52 + gx, lensY + 4)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.lineWidth = 1.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(leftX + 3, lensY + 7)
    ctx.lineTo(leftX + 6, lensY + 2.5)
    ctx.moveTo(rightX + 3, lensY + 7)
    ctx.lineTo(rightX + 6, lensY + 2.5)
    ctx.stroke()
  } else if (props.accessory === 'crown') {
    ctx.fillStyle = '#f59e0b'
    ctx.strokeStyle = '#b45309'
    ctx.lineWidth = 1.6
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(37, topY + 2)
    ctx.lineTo(39, topY - 9)
    ctx.lineTo(45, topY - 3)
    ctx.lineTo(50, topY - 12)
    ctx.lineTo(55, topY - 3)
    ctx.lineTo(61, topY - 9)
    ctx.lineTo(63, topY + 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#14b8a6'
    ctx.beginPath()
    ctx.moveTo(50, topY - 4.5)
    ctx.lineTo(52.8, topY - 1.5)
    ctx.lineTo(50, topY + 1)
    ctx.lineTo(47.2, topY - 1.5)
    ctx.closePath()
    ctx.fill()
  } else if (props.accessory === 'hat') {
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(30, topY + 1)
    ctx.quadraticCurveTo(32, topY - 10, 50, topY - 10)
    ctx.quadraticCurveTo(68, topY - 10, 70, topY + 1)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#0f766e'
    drawRoundedRect(ctx, 28, topY - 1, 49, 4, 2)
    ctx.fill()

    ctx.fillStyle = '#14b8a6'
    drawRoundedRect(ctx, 46, topY - 6, 8, 4, 1)
    ctx.fill()
  }
}

const drawVectorCharacter = (ctx, t) => {
  const isHappy = props.mood === 'happy' || props.mood === 'excited'
  const isBlinking = blinkRemain > 0
  const bob = reducedMotion ? 0 : Math.sin(t * 2.5) * 2.2
  const baseY = 56 + bob + jumpY

  const shadowScale = Math.max(0.55, 1 + jumpY / 55)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)'
  ctx.beginPath()
  ctx.ellipse(50, 86, 22 * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(50, baseY + 18)
  ctx.scale(scaleX, scaleY)
  ctx.translate(-50, -(baseY + 18))

  if (props.character === 'astro') {
    const sway = reducedMotion ? 0 : Math.sin(t * 3.2) * 2.2
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(50, baseY - 26)
    ctx.quadraticCurveTo(50 + sway * 0.6, baseY - 35, 50 + sway, baseY - 40)
    ctx.stroke()
    ctx.fillStyle = '#14b8a6'
    ctx.beginPath()
    ctx.arc(50 + sway, baseY - 41, 4, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#94a3b8'
    drawRoundedRect(ctx, 19, baseY - 12, 7, 16, 3)
    ctx.fill()
    drawRoundedRect(ctx, 74, baseY - 12, 7, 16, 3)
    ctx.fill()

    ctx.fillStyle = '#e2e8f0'
    drawRoundedRect(ctx, 24, baseY - 27, 52, 46, 16)
    ctx.fill()
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#0f172a'
    drawRoundedRect(ctx, 30, baseY - 18, 40, 26, 9)
    ctx.fill()

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    drawRoundedRect(ctx, 34, baseY - 15, 16, 3.5, 2)
    ctx.fill()

    const ex = lookX
    const ey = lookY
    if (isHappy) {
      drawHappyEye(ctx, 42 + ex, baseY - 4 + ey, 4.2, '#2dd4bf')
      drawHappyEye(ctx, 58 + ex, baseY - 4 + ey, 4.2, '#2dd4bf')
    } else if (isBlinking) {
      ctx.fillStyle = '#2dd4bf'
      drawRoundedRect(ctx, 38 + ex, baseY - 5 + ey, 8, 2.2, 1)
      ctx.fill()
      drawRoundedRect(ctx, 54 + ex, baseY - 5 + ey, 8, 2.2, 1)
      ctx.fill()
    } else {
      ctx.fillStyle = '#2dd4bf'
      drawRoundedRect(ctx, 39 + ex, baseY - 9 + ey, 6, 9, 3)
      ctx.fill()
      drawRoundedRect(ctx, 55 + ex, baseY - 9 + ey, 6, 9, 3)
      ctx.fill()
    }

    ctx.fillStyle = '#cbd5e1'
    drawRoundedRect(ctx, 35, baseY + 18, 30, 8, 4)
    ctx.fill()
    ctx.fillStyle = '#14b8a6'
    drawRoundedRect(ctx, 44, baseY + 20, 12, 3.5, 1.8)
    ctx.fill()
  } else if (props.character === 'cat') {
    const tailSwing = reducedMotion ? 0 : Math.sin(t * 3.4) * 6
    ctx.strokeStyle = '#263042'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(71, baseY + 14)
    ctx.quadraticCurveTo(86, baseY + 6 + tailSwing * 0.4, 83 + tailSwing * 0.4, baseY - 8)
    ctx.stroke()

    ctx.fillStyle = '#263042'
    ctx.beginPath()
    ctx.moveTo(27, baseY - 12)
    ctx.lineTo(25, baseY - 34)
    ctx.lineTo(44, baseY - 22)
    ctx.closePath()
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(73, baseY - 12)
    ctx.lineTo(75, baseY - 34)
    ctx.lineTo(56, baseY - 22)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#e89999'
    ctx.beginPath()
    ctx.moveTo(30, baseY - 16)
    ctx.lineTo(29, baseY - 28)
    ctx.lineTo(39, baseY - 21)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(70, baseY - 16)
    ctx.lineTo(71, baseY - 28)
    ctx.lineTo(61, baseY - 21)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#263042'
    drawRoundedRect(ctx, 25, baseY - 24, 50, 46, 18)
    ctx.fill()
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1.8
    ctx.stroke()

    const ex = lookX
    const ey = lookY
    if (isHappy) {
      drawHappyEye(ctx, 40 + ex, baseY - 5 + ey, 4.2, '#5eead4')
      drawHappyEye(ctx, 60 + ex, baseY - 5 + ey, 4.2, '#5eead4')
    } else if (isBlinking) {
      ctx.fillStyle = '#5eead4'
      drawRoundedRect(ctx, 36 + ex, baseY - 5 + ey, 8, 2.2, 1)
      ctx.fill()
      drawRoundedRect(ctx, 56 + ex, baseY - 5 + ey, 8, 2.2, 1)
      ctx.fill()
    } else {
      ctx.fillStyle = '#5eead4'
      ctx.beginPath()
      ctx.arc(40 + ex, baseY - 5 + ey, 4.2, 0, Math.PI * 2)
      ctx.arc(60 + ex, baseY - 5 + ey, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(40.6 + ex * 1.15, baseY - 5 + ey * 1.15, 1.9, 0, Math.PI * 2)
      ctx.arc(60.6 + ex * 1.15, baseY - 5 + ey * 1.15, 1.9, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.moveTo(47.5, baseY + 2)
    ctx.lineTo(52.5, baseY + 2)
    ctx.lineTo(50, baseY + 5)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(19, baseY + 1)
    ctx.lineTo(31, baseY + 2)
    ctx.moveTo(20, baseY + 6)
    ctx.lineTo(31, baseY + 5)
    ctx.moveTo(81, baseY + 1)
    ctx.lineTo(69, baseY + 2)
    ctx.moveTo(80, baseY + 6)
    ctx.lineTo(69, baseY + 5)
    ctx.stroke()
  } else if (props.character === 'slime') {
    const wobble = reducedMotion ? 0 : Math.sin(t * 4) * 1.5
    ctx.fillStyle = '#14b8a6'
    ctx.beginPath()
    ctx.moveTo(21, baseY + 14)
    ctx.bezierCurveTo(21, baseY - 18 - wobble, 34, baseY - 26 + wobble, 50, baseY - 26)
    ctx.bezierCurveTo(66, baseY - 26 + wobble, 79, baseY - 18 - wobble, 79, baseY + 14)
    ctx.quadraticCurveTo(79, baseY + 23, 66, baseY + 23)
    ctx.lineTo(34, baseY + 23)
    ctx.quadraticCurveTo(21, baseY + 23, 21, baseY + 14)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#0f766e'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = '#99f6e4'
    ctx.beginPath()
    ctx.ellipse(37, baseY - 11, 7, 3.8, -0.45, 0, Math.PI * 2)
    ctx.fill()

    const ex = lookX
    const ey = lookY
    if (isHappy) {
      drawHappyEye(ctx, 41 + ex, baseY + 1 + ey, 4, '#042f2e')
      drawHappyEye(ctx, 59 + ex, baseY + 1 + ey, 4, '#042f2e')
    } else if (isBlinking) {
      ctx.fillStyle = '#042f2e'
      drawRoundedRect(ctx, 37 + ex, baseY + 1 + ey, 8, 2.4, 1.2)
      ctx.fill()
      drawRoundedRect(ctx, 55 + ex, baseY + 1 + ey, 8, 2.4, 1.2)
      ctx.fill()
    } else {
      ctx.fillStyle = '#042f2e'
      ctx.beginPath()
      ctx.arc(41 + ex, baseY + 1 + ey, 3.8, 0, Math.PI * 2)
      ctx.arc(59 + ex, baseY + 1 + ey, 3.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(39.8 + ex, baseY - 0.4 + ey, 1.3, 0, Math.PI * 2)
      ctx.arc(57.8 + ex, baseY - 0.4 + ey, 1.3, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.strokeStyle = '#042f2e'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(50 + ex * 0.5, baseY + 6 + ey * 0.5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  } else {
    const wag = reducedMotion ? 0 : Math.sin(t * 5.2) * 5
    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.ellipse(78, baseY + 10 + wag * 0.35, 10, 6.5, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fef3c7'
    ctx.beginPath()
    ctx.arc(84, baseY + 6 + wag * 0.35, 4.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#d97706'
    ctx.beginPath()
    ctx.moveTo(27, baseY - 12)
    ctx.lineTo(24, baseY - 35)
    ctx.lineTo(43, baseY - 22)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(73, baseY - 12)
    ctx.lineTo(76, baseY - 35)
    ctx.lineTo(57, baseY - 22)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#f59e0b'
    drawRoundedRect(ctx, 24, baseY - 24, 52, 46, 18)
    ctx.fill()
    ctx.strokeStyle = '#b45309'
    ctx.lineWidth = 1.8
    ctx.stroke()

    ctx.fillStyle = '#fef3c7'
    ctx.beginPath()
    ctx.ellipse(50, baseY + 9, 21, 13, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fef3c7'
    drawRoundedRect(ctx, 36, baseY - 13, 6, 3, 1.5)
    ctx.fill()
    drawRoundedRect(ctx, 58, baseY - 13, 6, 3, 1.5)
    ctx.fill()

    const ex = lookX
    const ey = lookY
    if (isHappy) {
      drawHappyEye(ctx, 40 + ex, baseY - 4 + ey, 4, '#1f2937')
      drawHappyEye(ctx, 60 + ex, baseY - 4 + ey, 4, '#1f2937')
    } else if (isBlinking) {
      ctx.fillStyle = '#1f2937'
      drawRoundedRect(ctx, 36 + ex, baseY - 4 + ey, 8, 2.2, 1)
      ctx.fill()
      drawRoundedRect(ctx, 56 + ex, baseY - 4 + ey, 8, 2.2, 1)
      ctx.fill()
    } else {
      ctx.fillStyle = '#1f2937'
      ctx.beginPath()
      ctx.arc(40 + ex, baseY - 4 + ey, 3.6, 0, Math.PI * 2)
      ctx.arc(60 + ex, baseY - 4 + ey, 3.6, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#1f2937'
    ctx.beginPath()
    ctx.ellipse(50, baseY + 4, 3.5, 2.4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1.8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(50, baseY + 7, 4, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
  }

  drawVectorAccessory(ctx, baseY)

  ctx.restore()
}

const drawPixelCharacter = (ctx, t) => {
  if (!offscreen) {
    offscreen = document.createElement('canvas')
    offscreen.width = 20
    offscreen.height = 20
    offCtx = offscreen.getContext('2d')
  }
  const p = offCtx
  p.clearRect(0, 0, 20, 20)

  const bobPx = reducedMotion ? 0 : Math.round(Math.sin(t * 2.8) * 0.6)
  const jumpPx = Math.round(jumpY / 6)
  const oy = bobPx + jumpPx
  const eyeShift = Math.round(lookX * 0.4)
  const isBlinking = blinkRemain > 0
  const isHappy = props.mood === 'happy' || props.mood === 'excited'

  const px = (x, y, w, h, color) => {
    p.fillStyle = color
    p.fillRect(x, y + oy, w, h)
  }

  p.fillStyle = 'rgba(15, 23, 42, 0.28)'
  p.fillRect(6, 18, 8, 1)

  if (props.character === 'astro') {
    px(9, 2, 2, 1, '#14b8a6')
    px(9, 3, 2, 2, '#94a3b8')
    px(5, 5, 10, 9, '#e2e8f0')
    px(4, 7, 1, 5, '#94a3b8')
    px(15, 7, 1, 5, '#94a3b8')
    px(6, 7, 8, 5, '#0f172a')
    if (isBlinking) {
      px(7 + eyeShift, 9, 2, 1, '#2dd4bf')
      px(11 + eyeShift, 9, 2, 1, '#2dd4bf')
    } else if (isHappy) {
      px(7 + eyeShift, 8, 2, 1, '#2dd4bf')
      px(11 + eyeShift, 8, 2, 1, '#2dd4bf')
      px(7 + eyeShift, 9, 1, 1, '#2dd4bf')
      px(12 + eyeShift, 9, 1, 1, '#2dd4bf')
    } else {
      px(7 + eyeShift, 8, 2, 2, '#2dd4bf')
      px(11 + eyeShift, 8, 2, 2, '#2dd4bf')
    }
    px(7, 14, 6, 2, '#cbd5e1')
    px(8, 15, 4, 1, '#14b8a6')
  } else if (props.character === 'cat') {
    px(5, 3, 2, 3, '#263042')
    px(13, 3, 2, 3, '#263042')
    px(6, 4, 1, 2, '#e89999')
    px(13, 4, 1, 2, '#e89999')
    px(5, 6, 10, 9, '#263042')
    px(15, 11, 2, 2, '#263042')
    px(16, 8 + (reducedMotion ? 0 : Math.round(t * 2) % 2), 1, 3, '#263042')
    if (isBlinking) {
      px(7 + eyeShift, 9, 2, 1, '#5eead4')
      px(11 + eyeShift, 9, 2, 1, '#5eead4')
    } else {
      px(7 + eyeShift, 8, 2, 2, '#5eead4')
      px(11 + eyeShift, 8, 2, 2, '#5eead4')
    }
    px(9, 11, 2, 1, '#f59e0b')
  } else if (props.character === 'slime') {
    px(7, 6, 6, 1, '#0f766e')
    px(5, 7, 10, 2, '#14b8a6')
    px(4, 9, 12, 6, '#14b8a6')
    px(5, 15, 10, 1, '#0f766e')
    px(6, 8, 2, 1, '#99f6e4')
    if (isBlinking) {
      px(7 + eyeShift, 11, 2, 1, '#042f2e')
      px(11 + eyeShift, 11, 2, 1, '#042f2e')
    } else {
      px(7 + eyeShift, 10, 2, 2, '#042f2e')
      px(11 + eyeShift, 10, 2, 2, '#042f2e')
    }
    if (isHappy) {
      px(9, 13, 2, 1, '#042f2e')
    }
  } else {
    px(5, 3, 2, 3, '#d97706')
    px(13, 3, 2, 3, '#d97706')
    px(5, 6, 10, 9, '#f59e0b')
    px(6, 10, 8, 5, '#fef3c7')
    px(15, 10, 2, 2, '#d97706')
    px(16, 9, 1, 1, '#fef3c7')
    if (isBlinking) {
      px(7 + eyeShift, 9, 2, 1, '#1f2937')
      px(11 + eyeShift, 9, 2, 1, '#1f2937')
    } else {
      px(7 + eyeShift, 8, 2, 2, '#1f2937')
      px(11 + eyeShift, 8, 2, 2, '#1f2937')
    }
    px(9, 11, 2, 1, '#1f2937')
  }

  if (props.accessory && props.accessory !== 'none') {
    const pEyeY = props.character === 'slime' ? 10 : 8
    const pTopY = props.character === 'astro' ? 4 : 5

    if (props.accessory === 'glasses') {
      px(6 + eyeShift, pEyeY, 4, 2, '#0f172a')
      px(10 + eyeShift, pEyeY, 1, 1, '#94a3b8')
      px(11 + eyeShift, pEyeY, 4, 2, '#0f172a')
      px(7 + eyeShift, pEyeY, 1, 1, '#5eead4')
      px(12 + eyeShift, pEyeY, 1, 1, '#5eead4')
    } else if (props.accessory === 'crown') {
      const cy = Math.max(1, pTopY - 2)
      px(7, cy + 1, 6, 1, '#d97706')
      px(7, cy, 1, 1, '#f59e0b')
      px(9, cy - 1, 2, 2, '#f59e0b')
      px(12, cy, 1, 1, '#f59e0b')
      px(9, cy + 1, 2, 1, '#14b8a6')
    } else if (props.accessory === 'hat') {
      const hy = Math.max(1, pTopY - 2)
      px(6, hy, 8, 2, '#1e293b')
      px(9, hy + 1, 2, 1, '#14b8a6')
      px(6, pTopY, 10, 1, '#0f766e')
    }
  }

  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(offscreen, 0, 0, 100, 100)
  ctx.restore()
}

const drawParticles = (ctx) => {
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife)
    ctx.globalAlpha = alpha
    ctx.fillStyle = pt.color
    ctx.save()
    ctx.translate(pt.x, pt.y)
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size)
    ctx.restore()
  }
  ctx.globalAlpha = 1
}

const renderFrame = (dt) => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const targetPx = Math.round(props.size * dpr)
  if (canvas.width !== targetPx || canvas.height !== targetPx) {
    canvas.width = targetPx
    canvas.height = targetPx
  }

  if (!reducedMotion && dt > 0) {
    elapsed += dt
    lookX += (targetLookX - lookX) * Math.min(1, dt * 8)
    lookY += (targetLookY - lookY) * Math.min(1, dt * 8)

    if (blinkRemain > 0) {
      blinkRemain -= dt
    } else if (elapsed >= nextBlinkAt) {
      blinkRemain = 0.14
      nextBlinkAt = elapsed + 2.8 + Math.random() * 2.4
    }

    if (jumpY < 0 || jumpVy !== 0) {
      jumpVy += 720 * dt
      jumpY += jumpVy * dt
      if (jumpY > 0) {
        jumpY = 0
        if (Math.abs(jumpVy) > 45) {
          jumpVy = -jumpVy * 0.25
          scaleX = 1.14
          scaleY = 0.86
        } else {
          jumpVy = 0
        }
      }
    }

    const k = 180
    const damp = 14
    scaleVx += ((1 - scaleX) * k - scaleVx * damp) * dt
    scaleVy += ((1 - scaleY) * k - scaleVy * damp) * dt
    scaleX += scaleVx * dt
    scaleY += scaleVy * dt

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i]
      pt.vy += 120 * dt
      pt.x += pt.vx * dt
      pt.y += pt.vy * dt
      pt.life -= dt
      if (pt.life <= 0) particles.splice(i, 1)
    }
  }

  ctx.save()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const scaleFactor = canvas.width / 100
  ctx.scale(scaleFactor, scaleFactor)

  if (props.styleMode === 'pixel') {
    drawPixelCharacter(ctx, elapsed)
  } else {
    drawVectorCharacter(ctx, elapsed)
  }

  if (particles.length > 0) {
    drawParticles(ctx)
  }

  ctx.restore()
}

const loop = (now) => {
  if (!isVisible || isDocHidden || reducedMotion) {
    rafId = null
    return
  }
  const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016
  lastTime = now
  renderFrame(dt)
  rafId = requestAnimationFrame(loop)
}

const ensureRunning = () => {
  if (reducedMotion) {
    renderFrame(0)
    return
  }
  if (!isVisible || isDocHidden) return
  if (rafId === null) {
    lastTime = 0
    rafId = requestAnimationFrame(loop)
  }
}

const stopLoop = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

const onVisibilityChange = () => {
  isDocHidden = document.hidden
  if (isDocHidden) {
    stopLoop()
  } else {
    ensureRunning()
  }
}

watch(
  () => props.jumpSignal,
  (val, oldVal) => {
    if (val !== oldVal) {
      triggerSpringJump()
    }
  }
)

watch(
  () => [props.character, props.styleMode, props.mood, props.size, props.accessory],
  () => {
    renderFrame(0)
  }
)

onMounted(() => {
  reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  isDocHidden = document.hidden
  renderFrame(0)

  if (typeof IntersectionObserver !== 'undefined' && buttonRef.value) {
    io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting)
        if (isVisible) {
          ensureRunning()
        } else {
          stopLoop()
        }
      },
      { threshold: 0.05 }
    )
    io.observe(buttonRef.value)
  }

  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)
  ensureRunning()
})

onUnmounted(() => {
  stopLoop()
  if (io) io.disconnect()
  window.removeEventListener('pointermove', handlePointerMove)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <button
    ref="buttonRef"
    type="button"
    class="pet-canvas-btn"
    :style="{ width: props.size + 'px', height: props.size + 'px' }"
    :aria-label="'Elus pendamping Antigravity Pet (' + props.character + ', mode ' + props.styleMode + ')'"
    @click="handleClick"
  >
    <canvas
      ref="canvasRef"
      class="pet-canvas"
      :style="{ width: props.size + 'px', height: props.size + 'px' }"
    ></canvas>
  </button>
</template>

<style scoped>
.pet-canvas-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  background-color: var(--bg-raised);
  flex-shrink: 0;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.pet-canvas-btn:active {
  transform: scale(0.96);
}

@media (hover: hover) and (pointer: fine) {
  .pet-canvas-btn:hover {
    border-color: var(--accent);
  }
}

.pet-canvas {
  display: block;
  pointer-events: none;
}
</style>
