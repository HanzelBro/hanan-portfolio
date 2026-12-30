<script setup>
import { marqueeStack } from '../data/portfolioData.js'
</script>

<template>
  <section class="marquee-band" aria-label="Teknologi dan platform utama">
    <div class="marquee-viewport">
      <div class="marquee-track">
        <div
          v-for="group in 2"
          :key="'group-' + group"
          class="marquee-group"
          :aria-hidden="group === 2 ? 'true' : undefined"
        >
          <span
            v-for="item in marqueeStack"
            :key="'g' + group + '-' + item.name"
            class="marquee-chip"
          >
            <span :class="['chip-dot', 'tone-' + item.tone]" aria-hidden="true"></span>
            <span class="chip-name">{{ item.name }}</span>
            <span class="chip-tag mono">{{ item.tag }}</span>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.marquee-band {
  position: relative;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-hairline);
  background-color: var(--bg-section-tint);
  backdrop-filter: blur(8px);
  overflow: hidden;
}

.marquee-viewport {
  width: 100%;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
}

.marquee-track {
  display: flex;
  width: max-content;
  animation: marquee-scroll 36s linear infinite;
  will-change: transform;
}

.marquee-band:hover .marquee-track,
.marquee-band:focus-within .marquee-track {
  animation-play-state: paused;
}

.marquee-group {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-right: 12px;
  flex-shrink: 0;
}

.marquee-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background-color: var(--bg-card);
  border: 1px solid var(--border-hairline);
  border-radius: 999px;
  white-space: nowrap;
  box-shadow: var(--surface-highlight);
  transition: border-color var(--dur-fast) var(--ease-out);
}

.marquee-chip:hover {
  border-color: var(--border-strong);
}

.chip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.tone-teal {
  background-color: var(--accent);
  box-shadow: 0 0 10px var(--glow-accent);
}

.tone-cyan {
  background-color: var(--accent-cyan);
  box-shadow: 0 0 10px var(--glow-cyan);
}

.tone-amber {
  background-color: var(--accent-amber);
  box-shadow: 0 0 10px var(--glow-amber);
}

.tone-emerald {
  background-color: var(--accent-emerald);
  box-shadow: 0 0 10px var(--glow-emerald);
}

.chip-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.chip-tag {
  font-size: 11px;
  color: var(--text-muted);
}

@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-track {
    animation: none;
    flex-wrap: wrap;
    width: 100%;
    justify-content: center;
    padding: 0 16px;
    gap: 8px;
  }

  .marquee-group[aria-hidden="true"] {
    display: none;
  }

  .marquee-group {
    flex-wrap: wrap;
    justify-content: center;
    padding-right: 0;
  }
}
</style>
