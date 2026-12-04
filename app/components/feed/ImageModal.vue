<script setup lang="ts">
// 1:1 port of ImageModal.jsx: full-screen gallery with download, arrows and
// keyboard navigation (← → Esc).
const props = defineProps<{
  open: boolean
  images: FileAsset[]
  startIndex: number
}>()

const emit = defineEmits<{ close: [] }>()

const config = useRuntimeConfig()
const index = ref(0)
const downloading = ref(false)

watch(() => [props.open, props.startIndex] as const, ([open, start]) => {
  if (open) index.value = start
}, { immediate: true })

const current = computed(() => props.images[index.value])
const hasMultiple = computed(() => props.images.length > 1)

function prev() {
  if (hasMultiple.value) index.value = index.value === 0 ? props.images.length - 1 : index.value - 1
}
function next() {
  if (hasMultiple.value) index.value = index.value === props.images.length - 1 ? 0 : index.value + 1
}

useModalBehavior(() => props.open, () => emit('close'))
onKeyStroke('ArrowLeft', () => {
  if (props.open) prev()
})
onKeyStroke('ArrowRight', () => {
  if (props.open) next()
})

async function download() {
  if (!current.value) return
  downloading.value = true
  try {
    await downloadFile(current.value, config.public.apiBase)
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && current"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 dark:bg-black/90 backdrop-blur-sm cursor-default"
      @click.prevent.stop="emit('close')"
    >
      <div class="relative w-full h-full mx-4">
        <button
          type="button"
          class="absolute top-4 right-4 z-10 bg-black/50 hover:bg-opacity-70 text-white rounded-full p-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
          aria-label="Close modal"
          @click.prevent.stop="emit('close')"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>

        <button
          type="button"
          :disabled="downloading"
          class="absolute top-4 left-4 z-10 bg-black/50 hover:bg-opacity-70 text-white rounded-full p-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 cursor-pointer"
          aria-label="Download image"
          @click.prevent.stop="download"
        >
          <UIcon
            name="i-lucide-download"
            class="block w-5 h-5"
          />
        </button>

        <template v-if="hasMultiple">
          <button
            type="button"
            class="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-opacity-70 text-white rounded-full p-2 transition-all duration-200 focus:outline-none hover:ring-2 hover:ring-white cursor-pointer"
            aria-label="Previous image"
            @click.prevent.stop="prev"
          >
            <UIcon
              name="i-lucide-chevron-left"
              class="block w-5 h-5"
            />
          </button>
          <button
            type="button"
            class="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-opacity-70 text-white rounded-full p-2 transition-all duration-200 focus:outline-none hover:ring-2 hover:ring-white cursor-pointer"
            aria-label="Next image"
            @click.prevent.stop="next"
          >
            <UIcon
              name="i-lucide-chevron-right"
              class="block w-5 h-5"
            />
          </button>
          <div class="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
            {{ index + 1 }} / {{ images.length }}
          </div>
        </template>

        <div class="flex items-center justify-center h-full">
          <img
            :src="fileUrl(current.hash, config.public.apiBase) ?? undefined"
            :alt="`Post image ${index + 1}`"
            class="max-w-full max-h-[90vh] object-contain rounded-lg"
            @click.prevent.stop
          >
        </div>
      </div>
    </div>
  </Teleport>
</template>
