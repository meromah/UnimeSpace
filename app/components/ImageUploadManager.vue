<script setup lang="ts">
// 1:1 port of ImageUploadManager.jsx: banner + avatar pickers that upload as
// soon as a file is chosen (upload → hash → update), with retry on error,
// hover controls on desktop and a bottom sheet on mobile.
const props = withDefaults(defineProps<{
  avatar?: FileHashRef | null
  banner?: FileHashRef | null
  uploadAvatar: (file: File) => Promise<string | undefined>
  uploadBanner: (file: File) => Promise<string | undefined>
  updateAvatar: (hash: string) => Promise<unknown>
  updateBanner: (hash: string) => Promise<unknown>
  deleteAvatar: () => Promise<unknown>
  deleteBanner: () => Promise<unknown>
  avatarAlt?: string
  bannerAlt?: string
}>(), {
  avatar: null,
  banner: null,
  avatarAlt: 'Avatar',
  bannerAlt: 'Banner'
})

const emit = defineEmits<{ error: [message: string], uploading: [isUploading: boolean], changed: [] }>()

const config = useRuntimeConfig()

interface LocalImage {
  file: File
  url: string
  isUploading: boolean
  error: boolean
}
type Slot = 'avatar' | 'banner'

const local = reactive<Record<Slot, LocalImage | null>>({ avatar: null, banner: null })
const mobileMenu = ref<Slot | null>(null)
const avatarInput = useTemplateRef('avatarInput')
const bannerInput = useTemplateRef('bannerInput')

const avatarUrl = computed(() => local.avatar?.url || fileUrl(props.avatar?.file_hash, config.public.apiBase))
const bannerUrl = computed(() => local.banner?.url || fileUrl(props.banner?.file_hash, config.public.apiBase))

watch(() => !!(local.avatar?.isUploading || local.banner?.isUploading), v => emit('uploading', v))

async function send(slot: Slot) {
  const item = local[slot]
  if (!item) return
  item.isUploading = true
  item.error = false
  try {
    const hash = await (slot === 'avatar' ? props.uploadAvatar : props.uploadBanner)(item.file)
    if (!hash) throw new Error('Something went wrong')
    await (slot === 'avatar' ? props.updateAvatar : props.updateBanner)(hash)
    URL.revokeObjectURL(item.url)
    local[slot] = null
    emit('changed')
  } catch (err) {
    console.error('Upload error:', err)
    if (local[slot]) {
      local[slot]!.isUploading = false
      local[slot]!.error = true
    }
  }
}

function onPick(e: Event, slot: Slot) {
  const input = e.target as HTMLInputElement
  const file = Array.from(input.files ?? []).find(f => f.type.startsWith('image/'))
  input.value = ''
  if (!file) return
  if (local[slot]) URL.revokeObjectURL(local[slot]!.url)
  local[slot] = { file, url: URL.createObjectURL(file), isUploading: true, error: false }
  send(slot)
}

async function remove(slot: Slot) {
  try {
    await (slot === 'avatar' ? props.deleteAvatar : props.deleteBanner)()
    emit('changed')
  } catch (err) {
    console.error(`Delete ${slot} error:`, err)
    emit('error', (err as { data?: { message?: string } })?.data?.message || `Failed to remove ${slot}`)
  }
}

function pick(slot: Slot) {
  if (slot === 'avatar') avatarInput.value?.click()
  else bannerInput.value?.click()
}

onBeforeUnmount(() => {
  if (local.avatar) URL.revokeObjectURL(local.avatar.url)
  if (local.banner) URL.revokeObjectURL(local.banner.url)
})
</script>

<template>
  <div class="flex flex-col">
    <!-- Banner -->
    <div
      class="relative w-full h-20 md:h-32 rounded-lg overflow-hidden border transition-colors group"
      :class="[
        local.banner?.error ? 'border-red-500 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-700 hover:border-primary-blue dark:hover:border-primary-blue',
        local.banner?.isUploading ? 'animate-pulse' : ''
      ]"
    >
      <template v-if="bannerUrl">
        <img
          :src="bannerUrl"
          :alt="bannerAlt"
          class="w-full h-full object-cover"
        >
        <button
          v-if="local.banner?.error"
          type="button"
          class="absolute top-2 right-2 z-10 p-1.5 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors"
          aria-label="Retry banner upload"
          @click="send('banner')"
        >
          <UIcon
            name="i-lucide-rotate-cw"
            class="block w-5 h-5"
          />
        </button>
        <template v-else>
          <button
            type="button"
            class="md:hidden absolute inset-0 bg-black/20 dark:bg-black/40 active:bg-black/30 dark:active:bg-black/50 transition-colors"
            aria-label="Banner options"
            @click="mobileMenu = 'banner'"
          />
          <button
            type="button"
            class="hidden md:block absolute top-2 right-2 z-10 p-1.5 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors opacity-0 group-hover:opacity-100"
            aria-label="Remove banner"
            @click="remove('banner')"
          >
            <UIcon
              name="i-lucide-x"
              class="block w-4 h-4"
            />
          </button>
        </template>
        <button
          v-if="!local.banner?.isUploading"
          type="button"
          class="hidden md:block absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
          @click="pick('banner')"
        >
          <div class="flex items-center justify-center h-full">
            <div class="flex items-center gap-2 text-white">
              <UIcon
                name="i-lucide-image"
                class="block w-5 h-5"
              />
              <span class="text-sm font-medium">Change Banner</span>
            </div>
          </div>
          <p class="absolute bottom-2 right-2 text-xs text-white bg-black/60 px-2 py-1 rounded">
            3:1 ratio recommended
          </p>
        </button>
        <div
          v-else
          class="absolute inset-0 bg-black/60 flex items-center justify-center"
        >
          <span class="text-white text-xs md:text-sm">Uploading...</span>
        </div>
      </template>
      <template v-else>
        <button
          type="button"
          class="md:hidden absolute inset-0 bg-gradient-to-br from-blue-500 via-blue-600 to-purple-600 flex items-center justify-center active:brightness-90 transition-all"
          @click="mobileMenu = 'banner'"
        >
          <div class="flex items-center gap-2 text-white">
            <UIcon
              name="i-lucide-image"
              class="block w-5 h-5"
            />
            <span class="text-xs font-medium">Upload Banner</span>
          </div>
        </button>
        <button
          type="button"
          class="hidden md:block absolute inset-0 bg-gradient-to-br from-blue-500 via-blue-600 to-purple-600 hover:brightness-110 transition-all"
          @click="pick('banner')"
        >
          <div class="flex items-center justify-center h-full">
            <div class="flex items-center gap-2 text-white">
              <UIcon
                name="i-lucide-image"
                class="block w-6 h-6"
              />
              <span class="text-sm font-medium">Upload Banner</span>
            </div>
          </div>
          <p class="absolute bottom-2 right-2 text-xs text-white bg-black/60 px-2 py-1 rounded">
            3:1 ratio recommended
          </p>
        </button>
      </template>
    </div>

    <!-- Avatar: mobile -->
    <div class="md:hidden relative">
      <div class="absolute -top-8 left-4 w-20 h-20">
        <div
          class="relative w-full h-full rounded-full overflow-hidden border-4 bg-white dark:bg-neutral-800"
          :class="[
            local.avatar?.error ? 'border-red-500 dark:border-red-600' : 'border-white dark:border-neutral-800',
            local.avatar?.isUploading ? 'animate-pulse' : ''
          ]"
        >
          <template v-if="avatarUrl">
            <img
              :src="avatarUrl"
              :alt="avatarAlt"
              class="w-full h-full object-cover"
            >
            <button
              v-if="local.avatar?.error"
              type="button"
              class="absolute -top-1 -right-1 p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors z-50"
              aria-label="Retry avatar upload"
              @click="send('avatar')"
            >
              <UIcon
                name="i-lucide-rotate-cw"
                class="block w-3 h-3"
              />
            </button>
            <button
              v-else
              type="button"
              class="absolute inset-0 bg-black/20 dark:bg-black/40 active:bg-black/30 dark:active:bg-black/50 transition-colors"
              aria-label="Avatar options"
              @click="mobileMenu = 'avatar'"
            />
            <div
              v-if="local.avatar?.isUploading"
              class="absolute inset-0 bg-black/60 flex items-center justify-center"
            >
              <span class="text-white text-xs">Uploading...</span>
            </div>
          </template>
          <button
            v-else
            type="button"
            class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 active:brightness-90 transition-all"
            aria-label="Upload avatar"
            @click="mobileMenu = 'avatar'"
          >
            <UIcon
              name="i-lucide-camera"
              class="block w-5 h-5 text-white"
            />
          </button>
        </div>
      </div>
      <div class="h-12" />
    </div>

    <!-- Avatar: desktop -->
    <div class="hidden md:block relative">
      <div class="absolute -top-14 left-4 w-28 h-28 group">
        <div
          class="relative w-full h-full rounded-full overflow-hidden border-4 bg-white dark:bg-neutral-800"
          :class="[
            local.avatar?.error ? 'border-red-500 dark:border-red-600' : 'border-white dark:border-neutral-800',
            local.avatar?.isUploading ? 'animate-pulse' : ''
          ]"
        >
          <template v-if="avatarUrl">
            <img
              :src="avatarUrl"
              :alt="avatarAlt"
              class="w-full h-full object-cover"
            >
            <button
              v-if="!local.avatar?.isUploading"
              type="button"
              class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
              aria-label="Change avatar"
              @click="pick('avatar')"
            >
              <UIcon
                name="i-lucide-camera"
                class="block w-5 h-5 text-white"
              />
            </button>
            <div
              v-else
              class="absolute inset-0 bg-black/60 flex items-center justify-center"
            >
              <span class="text-white text-xs">Uploading...</span>
            </div>
          </template>
          <button
            v-else
            type="button"
            class="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 transition-all"
            aria-label="Upload avatar"
            @click="pick('avatar')"
          >
            <UIcon
              name="i-lucide-camera"
              class="block w-6 h-6 text-white"
            />
          </button>
        </div>
        <button
          v-if="avatarUrl && local.avatar?.error"
          type="button"
          class="absolute -top-1 -right-1 p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors z-50"
          aria-label="Retry avatar upload"
          @click="send('avatar')"
        >
          <UIcon
            name="i-lucide-rotate-cw"
            class="block w-4 h-4"
          />
        </button>
        <button
          v-if="avatarUrl && !local.avatar?.error"
          type="button"
          class="absolute -top-1 -right-1 p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors z-50 opacity-0 group-hover:opacity-100"
          aria-label="Remove avatar"
          @click="remove('avatar')"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-3 h-3"
          />
        </button>
      </div>
      <div class="h-14" />
    </div>

    <input
      ref="avatarInput"
      type="file"
      accept="image/*"
      class="hidden"
      @change="onPick($event, 'avatar')"
    >
    <input
      ref="bannerInput"
      type="file"
      accept="image/*"
      class="hidden"
      @change="onPick($event, 'banner')"
    >

    <!-- Mobile bottom sheet -->
    <template v-if="mobileMenu">
      <div
        class="md:hidden fixed inset-0 bg-black/50 z-40"
        @click="mobileMenu = null"
      />
      <div class="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-neutral-900 rounded-t-2xl z-50 animate-slide-up">
        <div class="p-4 space-y-2">
          <div class="w-12 h-1 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto mb-4" />
          <h3 class="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
            {{ mobileMenu === 'banner' ? 'Banner Image' : 'Avatar Image' }}
          </h3>
          <button
            type="button"
            class="w-full px-4 py-3 text-left text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-3"
            @click="pick(mobileMenu); mobileMenu = null"
          >
            <UIcon
              name="i-lucide-image"
              class="block w-5 h-5 text-primary-blue dark:text-blue-400"
            />
            <span class="font-medium">
              {{ (mobileMenu === 'banner' ? bannerUrl : avatarUrl) ? 'Change image' : 'Upload image' }}
            </span>
          </button>
          <button
            v-if="mobileMenu === 'banner' ? bannerUrl : avatarUrl"
            type="button"
            class="w-full px-4 py-3 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex items-center gap-3"
            @click="remove(mobileMenu); mobileMenu = null"
          >
            <UIcon
              name="i-lucide-x"
              class="block w-5 h-5"
            />
            <span class="font-medium">Remove image</span>
          </button>
          <button
            type="button"
            class="w-full px-4 py-3 text-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-lg transition-colors font-medium border border-neutral-200 dark:border-neutral-700"
            @click="mobileMenu = null"
          >
            Cancel
          </button>
        </div>
      </div>
    </template>
  </div>
</template>
