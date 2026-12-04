<script setup lang="ts">
// 1:1 port of PostFiles.jsx: one download row per non-image attachment.
defineProps<{ files: FileAsset[] }>()

const config = useRuntimeConfig()
const busy = ref<string | null>(null)

function fileIcon(mimetype: string) {
  if (mimetype.includes('pdf')) return { name: 'i-lucide-file-text', class: 'text-red-500' }
  if (mimetype.includes('word') || mimetype.includes('document')) return { name: 'i-lucide-file-text', class: 'text-blue-500' }
  if (mimetype.includes('excel') || mimetype.includes('spreadsheet')) return { name: 'i-lucide-file-text', class: 'text-green-500' }
  if (mimetype.includes('zip') || mimetype.includes('archive') || mimetype.includes('compressed')) return { name: 'i-lucide-file-text', class: 'text-yellow-500' }
  return { name: 'i-lucide-file', class: 'text-gray-500' }
}

function formatFileSize(bytes: number) {
  if (!bytes) return '0 B'
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${Number.parseFloat((bytes / 1024 ** i).toFixed(2))} ${sizes[i]}`
}

async function download(file: FileAsset) {
  busy.value = file.hash
  try {
    await downloadFile(file, config.public.apiBase)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="mt-3 space-y-2">
    <button
      v-for="file in files"
      :key="file.hash"
      type="button"
      :disabled="busy === file.hash"
      class="w-full flex items-center gap-3 p-3 bg-gray-50 dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded-lg border border-gray-200 dark:border-neutral-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
      @click.prevent.stop="download(file)"
    >
      <div class="flex-shrink-0">
        <UIcon
          :name="fileIcon(file.mimetype).name"
          class="block w-5 h-5"
          :class="fileIcon(file.mimetype).class"
        />
      </div>
      <div class="flex-1 text-left min-w-0">
        <p class="text-sm font-medium text-gray-900 dark:text-neutral-100 truncate">
          {{ file.filename }}
        </p>
        <p class="text-xs text-gray-500 dark:text-neutral-400">
          {{ formatFileSize(file.size) }}
        </p>
      </div>
      <div class="flex-shrink-0">
        <UIcon
          name="i-lucide-file"
          class="block w-4 h-4 text-gray-400 dark:text-neutral-500"
        />
      </div>
    </button>
  </div>
</template>
