<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({
  tilt: {
    type: Boolean,
    default: true
  },
  maxTilt: {
    type: Number,
    default: 5
  },
  tag: {
    type: String,
    default: 'div'
  }
})

const cardRef = ref(null)
let canInteract = false

onMounted(() => {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const finePointer = window.matchMedia?.('(pointer: fine)').matches
  canInteract = !prefersReduced && Boolean(finePointer)
})

const onPointerMove = (event) => {
  const el = cardRef.value
  if (!el || !canInteract || event.pointerType !== 'mouse') return

  const rect = el.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const px = Math.min(1, Math.max(0, x / rect.width))
  const py = Math.min(1, Math.max(0, y / rect.height))

  el.style.setProperty('--spot-x', `${x}px`)
  el.style.setProperty('--spot-y', `${y}px`)
  el.style.setProperty('--spot-opacity', '1')

  if (props.tilt) {
    const rotateY = (px - 0.5) * props.maxTilt * 2
    const rotateX = (0.5 - py) * props.maxTilt * 2
    el.style.transform = `perspective(960px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
  }
}

const onPointerLeave = () => {
  const el = cardRef.value
  if (!el) return
  el.style.setProperty('--spot-opacity', '0')
  if (props.tilt) {
    el.style.transform = ''
  }
}
</script>

<template>
  <component
    :is="props.tag"
    ref="cardRef"
    class="interactive-card"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <slot></slot>
    <span class="card-glow-layer" aria-hidden="true"></span>
  </component>
</template>

<style scoped>
.interactive-card {
  position: relative;
  transform-style: preserve-3d;
  transition:
    transform 260ms var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    box-shadow var(--dur-med) var(--ease-out);
  will-change: transform;
}

.card-glow-layer {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: var(--spot-opacity, 0);
  transition: opacity 280ms var(--ease-out);
  background: radial-gradient(
    320px circle at var(--spot-x, 50%) var(--spot-y, 50%),
    var(--glow-accent),
    transparent 62%
  );
  z-index: 2;
}

.interactive-card:hover {
  border-color: color-mix(in srgb, var(--accent) 42%, var(--border-strong));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.24), var(--surface-highlight);
}

@media (prefers-reduced-motion: reduce) {
  .interactive-card {
    transform: none !important;
  }

  .card-glow-layer {
    display: none;
  }
}
</style>
