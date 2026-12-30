<script setup>
const props = defineProps({
  tilt: {
    type: Boolean,
    default: false
  },
  maxTilt: {
    type: Number,
    default: 0
  },
  tag: {
    type: String,
    default: 'div'
  }
})
</script>

<template>
  <component :is="props.tag" class="surface-card">
    <slot></slot>
  </component>
</template>

<style scoped>
.surface-card {
  position: relative;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .surface-card:hover {
    border-color: var(--border-strong);
  }
}
</style>
