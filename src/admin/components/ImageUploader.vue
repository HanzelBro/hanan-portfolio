<script setup>
import { ref, computed } from 'vue'
import { Upload, Link as LinkIcon, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import { compressImageFile, formatBytes } from '../utils/imageCompress.js'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'Gambar' },
  prefix: { type: String, default: 'img' },
  maxDimension: { type: Number, default: 1600 },
  previewResolver: { type: Function, default: null }
})

const emit = defineEmits(['update:modelValue', 'uploaded'])

const fileInputRef = ref(null)
const isCompressing = ref(false)
const isDragging = ref(false)
const showUrlInput = ref(false)
const uploadStatus = ref('')
const uploadError = ref('')

const previewSrc = computed(() => {
  if (props.previewResolver) {
    return props.previewResolver(props.modelValue)
  }
  return props.modelValue
})

const processFile = async (file) => {
  if (!file) return
  uploadError.value = ''
  uploadStatus.value = ''
  isCompressing.value = true

  try {
    const compressed = await compressImageFile(file, {
      maxDimension: props.maxDimension,
      prefix: props.prefix
    })
    emit('uploaded', compressed)
    emit('update:modelValue', compressed.path)
    uploadStatus.value = `Siap upload: ${compressed.filename} (${formatBytes(compressed.sizeBytes)}, ${compressed.width}x${compressed.height})`
  } catch (err) {
    uploadError.value = err?.message || 'Gagal memproses gambar.'
  } finally {
    isCompressing.value = false
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}

const onFileChange = (event) => {
  const file = event.target?.files?.[0]
  processFile(file)
}

const onDrop = (event) => {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  processFile(file)
}
</script>

<template>
  <div class="img-uploader">
    <div class="img-uploader-header">
      <span class="field-label">{{ label }}</span>
      <button
        type="button"
        class="toggle-url-btn"
        @click="showUrlInput = !showUrlInput"
      >
        <LinkIcon :size="13" :stroke-width="1.75" aria-hidden="true" />
        <span>{{ showUrlInput ? 'Tutup input URL' : 'Pakai URL / path manual' }}</span>
      </button>
    </div>

    <div
      :class="['drop-zone', { dragging: isDragging }]"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <div class="thumb-wrap">
        <img v-if="previewSrc" :src="previewSrc" :alt="label" class="thumb-img" />
        <span v-else class="thumb-empty mono">No img</span>
      </div>

      <div class="drop-meta">
        <p class="path-display mono">{{ modelValue || 'Belum ada gambar' }}</p>
        <p class="hint-text">Auto-resize maks {{ maxDimension }}px (WebP/JPEG &le; 900 KB)</p>
        <div class="drop-actions">
          <button
            type="button"
            class="upload-btn"
            :disabled="isCompressing"
            @click="fileInputRef?.click()"
          >
            <Upload :size="14" :stroke-width="1.75" aria-hidden="true" />
            <span>{{ isCompressing ? 'Mengompresi...' : 'Pilih / Drop Gambar' }}</span>
          </button>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="sr-only"
            @change="onFileChange"
          />
        </div>
      </div>
    </div>

    <div v-if="showUrlInput" class="manual-url-row">
      <input
        type="text"
        class="admin-input mono"
        :value="modelValue"
        placeholder="/uploads/nama-file.webp, /images/..., atau https://..."
        @input="emit('update:modelValue', $event.target.value)"
      />
    </div>

    <p v-if="uploadStatus" class="status-msg status-ok">
      <CheckCircle2 :size="14" :stroke-width="1.75" aria-hidden="true" />
      <span>{{ uploadStatus }}</span>
    </p>
    <p v-if="uploadError" class="status-msg status-err">
      <AlertCircle :size="14" :stroke-width="1.75" aria-hidden="true" />
      <span>{{ uploadError }}</span>
    </p>
  </div>
</template>

<style scoped>
.img-uploader {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.img-uploader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.toggle-url-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: transparent;
  border: none;
  color: var(--accent-subtle-text);
  font-size: 12px;
  font-weight: 500;
  padding: 2px 4px;
}

.drop-zone {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.drop-zone.dragging {
  border-color: var(--accent);
  background: var(--accent-subtle);
}

.thumb-wrap {
  width: 84px;
  height: 60px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border-hairline);
  background: var(--bg-raised);
  display: grid;
  place-items: center;
}

.thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-empty {
  font-size: 11px;
  color: var(--text-muted);
}

.drop-meta {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.path-display {
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hint-text {
  font-size: 12px;
  color: var(--text-muted);
}

.drop-actions {
  margin-top: 4px;
}

.upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-raised);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 500;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .upload-btn:hover:not(:disabled) {
    border-color: var(--accent);
  }
}

.manual-url-row {
  margin-top: 2px;
}

.admin-input {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 13px;
}

.status-msg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.status-ok {
  color: var(--success);
}

.status-err {
  color: var(--error);
}

@media (max-width: 520px) {
  .drop-zone {
    flex-direction: column;
    align-items: flex-start;
  }
  .thumb-wrap {
    width: 100%;
    height: 120px;
  }
}
</style>
