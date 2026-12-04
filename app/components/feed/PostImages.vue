<script setup lang="ts">
// 1:1 port of PostImages.jsx: one image at a time with arrows and a counter;
// clicking the image opens the full-screen ImageModal.
const props = defineProps<{ images: FileAsset[] }>()

const config = useRuntimeConfig()
const index = ref(0)
const modalOpen = ref(false)

watch(() => props.images.length, () => {
  index.value = 0
})

const current = computed(() => props.images[index.value])
const hasMultiple = computed(() => props.images.length > 1)

function prev() {
  index.value = index.value === 0 ? props.images.length - 1 : index.value - 1
}
function next() {
  index.value = index.value === props.images.length - 1 ? 0 : index.value + 1
}
</script>

<template>
  <div
    v-if="current"
    class="flex items-center justify-center bg-black/55 backdrop-blur-sm cursor-default"
    @click.stop
  >
    <div class="relative w-full h-full mx-4">
      <template v-if="hasMultiple">
        <button
          type="button"
          class="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full p-2 transition-all duration-200 focus:outline-none hover:ring-2 hover:ring-white cursor-pointer"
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
          class="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 text-white rounded-full p-2 transition-all duration-200 focus:outline-none hover:ring-2 hover:ring-white cursor-pointer"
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
          class="max-w-full w-full object-contain"
          loading="lazy"
          @click.prevent.stop="modalOpen = true"
        >
      </div>
    </div>
    <FeedImageModal
      :open="modalOpen"
      :images="images"
      :start-index="index"
      @close="modalOpen = false"
    />
  </div>
</template>
