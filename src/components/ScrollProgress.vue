<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  routeKey: {
    type: String,
    default: ''
  }
})

const barRef = ref(null)
let rafId = null

const updateProgress = () => {
  rafId = null
  const el = barRef.value
  if (!el) return
  const doc = document.documentElement
  const maxScroll = doc.scrollHeight - window.innerHeight
  const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0
  el.style.transform = `scaleX(${ratio})`
}

const onScroll = () => {
  if (rafId === null) {
    rafId = requestAnimationFrame(updateProgress)
  }
}

watch(
  () => props.routeKey,
  async () => {
    if (barRef.value) {
      barRef.value.style.transform = 'scaleX(0)'
    }
    await nextTick()
    updateProgress()
  }
)

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <div class="scroll-track" aria-hidden="true">
    <div ref="barRef" class="scroll-bar"></div>
  </div>
</template>

<style scoped>
.scroll-track {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 120;
  pointer-events: none;
  background-color: transparent;
}

.scroll-bar {
  width: 100%;
  height: 100%;
  transform: scaleX(0);
  transform-origin: left center;
  background: linear-gradient(90deg, var(--accent) 0%, var(--accent-cyan) 45%, var(--accent-emerald) 75%, var(--accent-amber) 100%);
  will-change: transform;
}
</style>
