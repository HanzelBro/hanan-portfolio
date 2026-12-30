<script setup>
import { ref, computed } from 'vue'
import { useEventListener } from '@vueuse/core'
import {
  Headphones,
  Disc3,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Music,
  ArrowUpRight,
  X
} from 'lucide-vue-next'
import { profileData } from '../data/portfolioData.js'
import { parseSpotifyUrl } from '../utils/spotify.js'
import { useSound } from '../composables/useSound.js'
import { useAmbientAudio } from '../composables/useAmbientAudio.js'

const { soundEnabled, toggleSound } = useSound()
const {
  LOFI_TRACKS,
  ambientPlaying,
  currentTrackId,
  currentTrack,
  ambientVolume,
  toggleAmbient,
  selectTrack,
  nextTrack,
  prevTrack,
  setAmbientVolume
} = useAmbientAudio()

const isOpen = ref(false)
const rootRef = ref(null)

const isAnyActive = computed(() => ambientPlaying.value || soundEnabled.value)
const volumePercent = computed(() => Math.round(ambientVolume.value * 100))
const spotifyMeta = computed(() => parseSpotifyUrl(profileData.spotifyUrl))
const playlistLabel = computed(() => profileData.spotifyLabel?.trim() || 'Coding Playlist')

const toggleOpen = () => {
  isOpen.value = !isOpen.value
}

const closeMenu = () => {
  isOpen.value = false
}

const handleVolumeInput = (event) => {
  setAmbientVolume(event.target.value)
}

useEventListener(document, 'pointerdown', (event) => {
  if (!isOpen.value || !rootRef.value) return
  if (!rootRef.value.contains(event.target)) {
    closeMenu()
  }
})

useEventListener(window, 'keydown', (event) => {
  if (event.key === 'Escape' && isOpen.value) {
    closeMenu()
  }
})
</script>

<template>
  <div ref="rootRef" class="audio-menu-root">
    <button
      type="button"
      :class="['audio-trigger-btn', { 'audio-trigger-active': isAnyActive || isOpen }]"
      aria-haspopup="dialog"
      :aria-expanded="isOpen"
      aria-label="Pengaturan audio dan musik Lo-Fi"
      :title="ambientPlaying ? 'Lo-Fi aktif: ' + currentTrack.title : 'Audio & musik Lo-Fi'"
      @click="toggleOpen"
    >
      <Disc3 v-if="ambientPlaying" :size="17" :stroke-width="1.5" class="disc-spin" aria-hidden="true" />
      <Headphones v-else :size="17" :stroke-width="1.5" aria-hidden="true" />
      <span v-if="isAnyActive" class="audio-dot" aria-hidden="true"></span>
    </button>

    <Transition name="audio-pop">
      <div
        v-if="isOpen"
        class="audio-popover"
        role="dialog"
        aria-label="Panel Audio"
      >
        <div class="popover-head">
          <span class="popover-title">Audio & Lo-Fi</span>
          <button
            type="button"
            class="popover-close"
            aria-label="Tutup panel audio"
            @click="closeMenu"
          >
            <X :size="14" :stroke-width="1.75" aria-hidden="true" />
          </button>
        </div>

        <div class="lofi-section">
          <div class="now-playing">
            <div class="now-meta">
              <div class="now-title-row">
                <span class="now-title">{{ currentTrack.title }}</span>
                <span v-if="ambientPlaying" class="eq-bars" aria-hidden="true">
                  <span class="eq-bar"></span>
                  <span class="eq-bar"></span>
                  <span class="eq-bar"></span>
                </span>
              </div>
              <span class="now-sub mono">{{ currentTrack.subtitle }}</span>
            </div>
          </div>

          <div class="transport-row">
            <button
              type="button"
              class="transport-btn"
              aria-label="Lagu sebelumnya"
              @click="prevTrack"
            >
              <SkipBack :size="15" :stroke-width="1.6" aria-hidden="true" />
            </button>

            <button
              type="button"
              :class="['transport-play', { playing: ambientPlaying }]"
              :aria-pressed="ambientPlaying"
              @click="toggleAmbient"
            >
              <Pause v-if="ambientPlaying" :size="15" :stroke-width="1.75" aria-hidden="true" />
              <Play v-else :size="15" :stroke-width="1.75" aria-hidden="true" />
              <span>{{ ambientPlaying ? 'Jeda' : 'Putar' }}</span>
            </button>

            <button
              type="button"
              class="transport-btn"
              aria-label="Lagu berikutnya"
              @click="nextTrack()"
            >
              <SkipForward :size="15" :stroke-width="1.6" aria-hidden="true" />
            </button>
          </div>

          <div class="track-grid" role="group" aria-label="Pilih lagu Lo-Fi">
            <button
              v-for="(track, idx) in LOFI_TRACKS"
              :key="track.id"
              type="button"
              :class="['track-item', { active: currentTrackId === track.id }]"
              :aria-pressed="currentTrackId === track.id"
              @click="selectTrack(track.id, { autoPlay: true })"
            >
              <span class="track-num mono">0{{ idx + 1 }}</span>
              <span class="track-name">{{ track.title }}</span>
            </button>
          </div>

          <label class="vol-row">
            <span class="vol-label mono">Vol {{ volumePercent }}%</span>
            <input
              type="range"
              min="0.05"
              max="1"
              step="0.05"
              :value="ambientVolume"
              class="vol-slider"
              aria-label="Volume musik Lo-Fi"
              @input="handleVolumeInput"
            />
          </label>
        </div>

        <div class="popover-divider"></div>

        <div class="sfx-row">
          <div class="sfx-meta">
            <Volume2 v-if="soundEnabled" :size="15" :stroke-width="1.5" class="sfx-icon active" aria-hidden="true" />
            <VolumeX v-else :size="15" :stroke-width="1.5" class="sfx-icon" aria-hidden="true" />
            <div>
              <div class="sfx-title">Efek Suara UI</div>
              <div class="sfx-sub">Klik & transisi</div>
            </div>
          </div>

          <button
            type="button"
            :class="['sfx-pill', 'mono', { active: soundEnabled }]"
            :aria-pressed="soundEnabled"
            @click="toggleSound"
          >
            {{ soundEnabled ? 'Aktif' : 'Mati' }}
          </button>
        </div>

        <template v-if="spotifyMeta.valid">
          <div class="popover-divider"></div>

          <a
            :href="spotifyMeta.openUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="spotify-row"
            aria-label="Buka playlist di Spotify"
            @click="closeMenu"
          >
            <div class="spotify-meta">
              <Music :size="14" :stroke-width="1.6" class="spotify-icon" aria-hidden="true" />
              <span class="spotify-label">{{ playlistLabel }}</span>
            </div>

            <span class="spotify-ext mono">
              <span>Spotify</span>
              <ArrowUpRight :size="12" :stroke-width="1.6" aria-hidden="true" />
            </span>
          </a>
        </template>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.audio-menu-root {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.audio-trigger-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  background-color: transparent;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .audio-trigger-btn {
    width: 36px;
    height: 36px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .audio-trigger-btn:hover {
    background-color: var(--bg-raised);
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.audio-trigger-btn:active {
  transform: scale(0.97);
}

.audio-trigger-active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

.audio-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--accent);
}

@media (min-width: 768px) {
  .audio-dot {
    top: 5px;
    right: 5px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .disc-spin {
    animation: discSpin 4.5s linear infinite;
  }
}

@keyframes discSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.audio-popover {
  position: fixed;
  top: calc(68px + env(safe-area-inset-top, 0px));
  left: 12px;
  right: 12px;
  max-height: calc(100dvh - 96px);
  overflow-y: auto;
  z-index: 150;
  padding: 14px;
  border-radius: var(--radius-xl);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float), var(--surface-highlight);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (min-width: 640px) {
  .audio-popover {
    position: absolute;
    top: calc(100% + 10px);
    left: auto;
    right: 0;
    width: 320px;
    max-height: calc(100dvh - 88px);
  }
}

.popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.popover-title {
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.popover-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: transparent;
  color: var(--text-muted);
  transition:
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .popover-close:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }
}

.lofi-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.now-playing {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.now-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.now-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.now-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.now-sub {
  font-size: 11.5px;
  color: var(--text-muted);
}

.eq-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
  flex-shrink: 0;
}

.eq-bar {
  width: 2px;
  height: 4px;
  border-radius: 1px;
  background-color: var(--accent);
  transform-origin: bottom center;
  animation: eqPulse 0.9s ease-in-out infinite;
}

.eq-bar:nth-child(2) {
  height: 10px;
  animation-delay: 0.2s;
}

.eq-bar:nth-child(3) {
  height: 6px;
  animation-delay: 0.4s;
}

@keyframes eqPulse {
  0%, 100% {
    transform: scaleY(0.45);
  }
  50% {
    transform: scaleY(1);
  }
}

.transport-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.transport-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.transport-play {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 40px;
  padding: 0 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-strong);
  background-color: var(--bg-raised);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.transport-play.playing {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 48%, transparent);
  color: var(--accent-subtle-text);
}

@media (hover: hover) and (pointer: fine) {
  .transport-btn:hover,
  .transport-play:hover {
    border-color: var(--accent);
    color: var(--accent-subtle-text);
  }
}

.transport-btn:active,
.transport-play:active {
  transform: scale(0.97);
}

.track-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.track-item {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-card);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 11.5px;
  text-align: left;
  min-width: 0;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.track-item.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

@media (hover: hover) and (pointer: fine) {
  .track-item:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.track-num {
  font-size: 10.5px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.track-item.active .track-num {
  color: var(--accent-subtle-text);
}

.track-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vol-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 2px;
}

.vol-label {
  font-size: 11px;
  color: var(--text-muted);
  min-width: 54px;
}

.vol-slider {
  flex: 1;
  min-width: 0;
  accent-color: var(--accent);
  cursor: pointer;
}

.popover-divider {
  height: 1px;
  background-color: var(--border-hairline);
}

.sfx-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sfx-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sfx-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.sfx-icon.active {
  color: var(--accent);
}

.sfx-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.sfx-sub {
  font-size: 11.5px;
  color: var(--text-muted);
}

.sfx-pill {
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background-color: var(--bg-raised);
  color: var(--text-secondary);
  font-size: 11.5px;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.sfx-pill.active {
  background-color: var(--accent-subtle);
  border-color: color-mix(in srgb, var(--accent) 44%, transparent);
  color: var(--accent-subtle-text);
}

@media (hover: hover) and (pointer: fine) {
  .sfx-pill:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }
}

.spotify-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 36px;
  padding: 4px 6px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out);
}

.spotify-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.spotify-icon {
  color: var(--accent);
  flex-shrink: 0;
}

.spotify-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.spotify-ext {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--accent-subtle-text);
  flex-shrink: 0;
  transition: color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .spotify-row:hover {
    background-color: var(--bg-raised);
  }

  .spotify-row:hover .spotify-ext {
    color: var(--accent-hover);
  }
}

.audio-pop-enter-active,
.audio-pop-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-out),
    transform var(--dur-fast) var(--ease-out);
}

.audio-pop-enter-from,
.audio-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .eq-bar {
    animation: none;
    transform: scaleY(0.75);
  }

  .audio-pop-enter-from,
  .audio-pop-leave-to {
    transform: none;
  }
}
</style>
