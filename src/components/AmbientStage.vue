<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const spotRef = ref(null)

let rafId = null
let targetX = 0
let targetY = 0
let currentX = 0
let currentY = 0
let active = false
let enabled = false

const tick = () => {
  currentX += (targetX - currentX) * 0.12
  currentY += (targetY - currentY) * 0.12

  if (spotRef.value) {
    spotRef.value.style.setProperty('--cursor-x', `${currentX}px`)
    spotRef.value.style.setProperty('--cursor-y', `${currentY}px`)
  }

  const delta = Math.abs(targetX - currentX) + Math.abs(targetY - currentY)
  if (active || delta > 0.5) {
    rafId = requestAnimationFrame(tick)
  } else {
    rafId = null
  }
}

const handlePointerMove = (event) => {
  if (!enabled || event.pointerType !== 'mouse') return
  targetX = event.clientX
  targetY = event.clientY
  if (!active) {
    active = true
    spotRef.value?.setAttribute('data-visible', '')
  }
  if (rafId === null) {
    rafId = requestAnimationFrame(tick)
  }
}

const handlePointerLeave = () => {
  active = false
  spotRef.value?.removeAttribute('data-visible')
}

onMounted(() => {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const finePointer = window.matchMedia?.('(pointer: fine)').matches
  if (prefersReduced || !finePointer) return

  enabled = true
  targetX = window.innerWidth * 0.5
  targetY = window.innerHeight * 0.3
  currentX = targetX
  currentY = targetY

  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  document.addEventListener('mouseleave', handlePointerLeave)
})

onUnmounted(() => {
  window.removeEventListener('pointermove', handlePointerMove)
  document.removeEventListener('mouseleave', handlePointerLeave)
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <div class="ambient-stage" aria-hidden="true">
    <div class="tech-grid"></div>
    <div class="aurora-orb aurora-orb-1"></div>
    <div class="aurora-orb aurora-orb-2"></div>
    <div class="aurora-orb aurora-orb-3"></div>
    <div ref="spotRef" class="cursor-glow"></div>
  </div>
</template>

<style scoped>
.ambient-stage {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background-color: var(--bg-body);
}

.tech-grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, var(--border-strong) 1px, transparent 1px);
  background-size: 28px 28px;
  opacity: 0.42;
  mask-image: radial-gradient(ellipse 85% 75% at 50% 25%, #000 35%, transparent 100%);
  -webkit-mask-image: radial-gradient(ellipse 85% 75% at 50% 25%, #000 35%, transparent 100%);
}

.aurora-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(88px);
  will-change: transform;
}

.aurora-orb-1 {
  width: min(560px, 70vw);
  height: min(560px, 70vw);
  top: -160px;
  left: -120px;
  background: radial-gradient(circle, var(--glow-accent) 0%, var(--glow-cyan) 42%, transparent 72%);
  animation: orb-drift-1 18s ease-in-out infinite alternate;
}

.aurora-orb-2 {
  width: min(500px, 64vw);
  height: min(500px, 64vw);
  top: 60px;
  right: -140px;
  background: radial-gradient(circle, var(--glow-amber) 0%, transparent 70%);
  animation: orb-drift-2 22s ease-in-out infinite alternate;
}

.aurora-orb-3 {
  width: min(520px, 66vw);
  height: min(520px, 66vw);
  bottom: -180px;
  left: 28%;
  background: radial-gradient(circle, var(--glow-emerald) 0%, var(--glow-cyan) 45%, transparent 72%);
  animation: orb-drift-3 25s ease-in-out infinite alternate;
}

.cursor-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 420ms var(--ease-out);
  background: radial-gradient(
    460px circle at var(--cursor-x, 50vw) var(--cursor-y, 30vh),
    var(--glow-accent),
    transparent 65%
  );
}

.cursor-glow[data-visible] {
  opacity: 0.9;
}

@keyframes orb-drift-1 {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  50% { transform: translate3d(90px, 60px, 0) scale(1.08); }
  100% { transform: translate3d(40px, 120px, 0) scale(0.95); }
}

@keyframes orb-drift-2 {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  50% { transform: translate3d(-80px, 90px, 0) scale(1.1); }
  100% { transform: translate3d(-30px, 180px, 0) scale(0.94); }
}

@keyframes orb-drift-3 {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  50% { transform: translate3d(70px, -80px, 0) scale(1.06); }
  100% { transform: translate3d(-90px, -40px, 0) scale(0.96); }
}

@media (prefers-reduced-motion: reduce) {
  .aurora-orb {
    animation: none;
  }

  .cursor-glow {
    display: none;
  }
}
</style>
