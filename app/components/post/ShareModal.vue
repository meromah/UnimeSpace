<script setup lang="ts">
// 1:1 port of ShareModal.jsx.
const props = defineProps<{
  open: boolean
  url: string
  title?: string | null
}>()

const emit = defineEmits<{ close: [] }>()

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

useModalBehavior(() => props.open, () => emit('close'))
watch(() => props.open, (open) => {
  if (!open) copied.value = false
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(props.url)
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy link:', err)
  }
}

interface ShareOption {
  id: string
  name: string
  color: string
  img?: string
  url?: string
}

const options = computed<ShareOption[]>(() => {
  const url = encodeURIComponent(props.url)
  const text = encodeURIComponent(props.title || '')
  return [
    { id: 'copy', name: 'Copy Link', color: 'bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-700 dark:text-neutral-200' },
    { id: 'twitter', name: 'Twitter', img: '/images/share/X_logo.svg', color: 'bg-black hover:bg-gray-800 text-white', url: `https://twitter.com/intent/tweet?url=${url}&text=${text}` },
    { id: 'facebook', name: 'Facebook', img: '/images/share/Facebook_logo.svg', color: 'bg-blue-600 hover:bg-blue-700 text-white', url: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { id: 'telegram', name: 'Telegram', img: '/images/share/Telegram_logo.svg', color: 'bg-blue-500 hover:bg-blue-600 text-white', url: `https://t.me/share/url?url=${url}&text=${text}` },
    { id: 'whatsapp', name: 'WhatsApp', img: '/images/share/WhatsApp_logo.svg', color: 'bg-green-500 hover:bg-green-600 text-white', url: `https://wa.me/?text=${encodeURIComponent(`${props.title || ''} ${props.url}`)}` }
  ]
})

function onOption(option: ShareOption) {
  if (option.id === 'copy') {
    copyLink()
  } else if (option.url) {
    window.open(option.url, '_blank', 'noopener,noreferrer')
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm cursor-default"
      @click.stop="emit('close')"
    >
      <div
        class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full mx-4 relative"
        @click.stop
      >
        <button
          type="button"
          class="absolute top-4 right-4 text-gray-400 dark:text-neutral-400 hover:text-gray-600 dark:hover:text-neutral-200 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-neutral-600 rounded-full p-1 cursor-pointer"
          aria-label="Close modal"
          @click="emit('close')"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>

        <div class="px-6 pt-6 pb-4 border-b border-gray-200 dark:border-neutral-700">
          <h2 class="text-xl font-bold text-gray-900 dark:text-neutral-100">
            Share this post
          </h2>
          <p class="text-sm text-gray-500 dark:text-neutral-400 mt-1">
            Choose how you want to share
          </p>
        </div>

        <div class="p-6">
          <div class="grid grid-cols-2 gap-3">
            <button
              v-for="option in options"
              :key="option.id"
              type="button"
              class="flex flex-col items-center justify-center gap-2 p-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-300 cursor-pointer"
              :class="option.color"
              @click="onOption(option)"
            >
              <UIcon
                v-if="option.id === 'copy'"
                :name="copied ? 'i-lucide-copy' : 'i-lucide-link'"
                class="block w-6 h-6"
              />
              <img
                v-else
                :src="option.img"
                class="w-6 h-6"
                alt=""
              >
              <span class="text-sm font-medium">{{ option.name }}</span>
              <span
                v-if="option.id === 'copy' && copied"
                class="text-xs text-green-600 font-semibold"
              >
                Copied!
              </span>
            </button>
          </div>
        </div>

        <div class="px-6 pb-6">
          <div class="bg-gray-50 dark:bg-neutral-800 rounded-lg p-3 border border-gray-200 dark:border-neutral-700">
            <p class="text-xs text-gray-500 dark:text-neutral-400 mb-1">
              Link to share:
            </p>
            <p class="text-sm text-gray-700 dark:text-neutral-300 break-all">
              {{ url }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
