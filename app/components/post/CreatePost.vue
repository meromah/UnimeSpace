<script setup lang="ts">
// 1:1 port of CreatePost.jsx in its board-page form (board already known):
// Edit/Preview tabs, title, markdown body, image/file attachments uploaded to
// /files/post as soon as they are picked, then sent as file_hashes.
const props = defineProps<{ boardName: string }>()
const emit = defineEmits<{ cancel: [], created: [] }>()

const api = useApi()
const { show: showToast } = useAppToast()

interface Upload {
  id: string
  file: File
  name: string
  size: number
  url?: string
  isUploading: boolean
  error: boolean
}

const title = ref('')
const body = ref('')
const preview = ref(false)
const images = ref<Upload[]>([])
const files = ref<Upload[]>([])
const hashes = new Map<string, string>()
const submitting = ref(false)

const imageInput = useTemplateRef('imageInput')
const fileInput = useTemplateRef('fileInput')
const bodyRef = useTemplateRef('bodyRef')

const isValid = computed(() => title.value.trim().length > 0 && body.value.trim().length > 0)

function resizeBody() {
  const el = bodyRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}
watch(body, () => nextTick(resizeBody))

let seq = 0
function toUploads(list: FileList | null, wantImages: boolean): Upload[] {
  return Array.from(list ?? [])
    .filter(f => f.type.startsWith('image/') === wantImages)
    .map(file => ({
      id: `${Date.now()}-${seq++}`,
      file,
      name: file.name,
      size: file.size,
      url: wantImages ? URL.createObjectURL(file) : undefined,
      isUploading: true,
      error: false
    }))
}

type ListName = 'images' | 'files'
const listOf = (name: ListName) => (name === 'images' ? images : files)

async function upload(name: ListName, item: Upload) {
  const list = listOf(name)
  const set = (patch: Partial<Upload>) => {
    list.value = list.value.map(i => (i.id === item.id ? { ...i, ...patch } : i))
  }
  set({ isUploading: true, error: false })
  try {
    const form = new FormData()
    form.append('payload[0][id]', item.id)
    form.append('payload[0][file]', item.file)
    const res = await api<{ files?: Record<string, string>[] }>('/files/post', { method: 'POST', body: form })
    for (const entry of res.files ?? []) {
      for (const [id, hash] of Object.entries(entry)) hashes.set(id, hash)
    }
    set({ isUploading: false })
  } catch {
    set({ isUploading: false, error: true })
  }
}

function onPick(e: Event, wantImages: boolean) {
  const input = e.target as HTMLInputElement
  const added = toUploads(input.files, wantImages)
  input.value = ''
  const name: ListName = wantImages ? 'images' : 'files'
  listOf(name).value = [...listOf(name).value, ...added]
  added.forEach(item => upload(name, item))
}

function remove(name: ListName, id: string) {
  const list = listOf(name)
  const item = list.value.find(i => i.id === id)
  if (item?.url) URL.revokeObjectURL(item.url)
  hashes.delete(id)
  list.value = list.value.filter(i => i.id !== id)
}

function reset() {
  title.value = ''
  body.value = ''
  images.value.forEach(i => i.url && URL.revokeObjectURL(i.url))
  images.value = []
  files.value = []
  hashes.clear()
  preview.value = false
}

function cancel() {
  reset()
  emit('cancel')
}

async function submit() {
  if (!isValid.value || submitting.value) return
  submitting.value = true
  try {
    await api(`/boards/${props.boardName}/posts`, {
      method: 'POST',
      body: { title: title.value, body: body.value, file_hashes: [...hashes.values()] }
    })
    reset()
    emit('created')
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => images.value.forEach(i => i.url && URL.revokeObjectURL(i.url)))

const tabClass = (active: boolean) => (active
  ? 'text-primary-blue dark:text-blue-400 border border-primary-blue dark:border-blue-400 bg-primary-blue/5 dark:bg-blue-400/10'
  : 'text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800')
</script>

<template>
  <form
    class="p-4 space-y-4"
    @submit.prevent="submit"
  >
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-medium text-neutral-900/50 dark:text-neutral-100">
        Markdown supported
      </h3>
      <div class="flex gap-2">
        <button
          type="button"
          class="px-3 py-1.5 text-xs font-medium rounded-lg focus:outline-none transition-colors"
          :class="tabClass(!preview)"
          @click="preview = false"
        >
          Edit
        </button>
        <button
          type="button"
          class="px-3 py-1.5 text-xs font-medium rounded-lg focus:outline-none transition-colors"
          :class="tabClass(preview)"
          @click="preview = true"
        >
          Preview
        </button>
      </div>
    </div>

    <template v-if="!preview">
      <div class="flex flex-col gap-2">
        <label class="text-sm font-medium text-neutral-800 dark:text-neutral-100">
          Post Title *
        </label>
        <input
          v-model="title"
          type="text"
          placeholder="Post title"
          class="w-full px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition"
        >
      </div>

      <div class="flex flex-col gap-2">
        <label class="text-sm font-medium text-neutral-800 dark:text-neutral-100">
          Post Body *
        </label>
        <textarea
          ref="bodyRef"
          v-model="body"
          rows="1"
          placeholder="What's on your mind?"
          class="w-full min-h-[120px] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition resize-y"
          style="overflow: hidden; resize: none"
        />
      </div>
    </template>
    <div
      v-else
      class="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4 bg-neutral-50 dark:bg-neutral-800"
    >
      <h2
        v-if="title"
        class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-3 pb-3 border-b border-neutral-200 dark:border-neutral-700"
      >
        {{ title }}
      </h2>
      <MarkdownViewer :source="body || '*No content yet*'" />
    </div>

    <!-- Attachment buttons -->
    <div class="flex gap-2">
      <button
        type="button"
        class="flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
        @click="imageInput?.click()"
      >
        <UIcon
          name="i-lucide-image"
          class="block w-4 h-4"
        />
        <span>Image</span>
      </button>
      <input
        ref="imageInput"
        type="file"
        accept="image/*"
        multiple
        class="hidden"
        @change="onPick($event, true)"
      >
      <button
        type="button"
        class="flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
        @click="fileInput?.click()"
      >
        <UIcon
          name="i-lucide-paperclip"
          class="block w-4 h-4"
        />
        <span>File</span>
      </button>
      <input
        ref="fileInput"
        type="file"
        multiple
        class="hidden"
        @change="onPick($event, false)"
      >
    </div>

    <!-- Image previews -->
    <div
      v-if="images.length"
      class="grid grid-cols-2 md:grid-cols-3 gap-3"
    >
      <div
        v-for="image in images"
        :key="image.id"
        class="relative group rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700"
        :class="image.error ? 'ring-2 ring-red-500 dark:ring-red-600' : ''"
      >
        <img
          :src="image.url"
          :alt="image.name"
          class="w-full h-32 object-cover"
        >
        <button
          v-if="image.error"
          type="button"
          class="absolute top-2 right-2 p-1 bg-red-500 dark:bg-red-600 text-white rounded-full hover:bg-red-600 dark:hover:bg-red-700 transition-colors"
          aria-label="Retry upload"
          @click="upload('images', image)"
        >
          <UIcon
            name="i-lucide-rotate-cw"
            class="block w-7 h-7"
          />
        </button>
        <button
          v-else
          type="button"
          class="absolute top-2 right-2 p-1 bg-red-500 dark:bg-red-600 text-white rounded-full md:opacity-0 md:group-hover:opacity-100 hover:bg-red-600 dark:hover:bg-red-700 transition-all"
          aria-label="Remove image"
          @click="remove('images', image.id)"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-4 h-4"
          />
        </button>
        <div class="absolute bottom-0 left-0 right-0 bg-black/50 dark:bg-black/70 text-white text-xs p-2 truncate">
          {{ image.name }}
        </div>
      </div>
    </div>

    <!-- File previews -->
    <div
      v-if="files.length"
      class="space-y-2"
    >
      <div
        v-for="file in files"
        :key="file.id"
        class="flex items-center justify-between p-2 bg-neutral-50 dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700"
        :class="[file.isUploading ? 'animate-pulse' : '', file.error ? 'ring-2 ring-red-500 dark:ring-red-600' : '']"
      >
        <div class="flex items-center gap-2 flex-1 min-w-0">
          <UIcon
            name="i-lucide-file-text"
            class="block w-4 h-4 text-neutral-400 dark:text-neutral-500 flex-shrink-0"
          />
          <span class="text-sm text-neutral-700 dark:text-neutral-200 truncate">{{ file.name }}</span>
          <span class="block text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
            {{ (file.size / 1024).toFixed(1) }} KB
          </span>
        </div>
        <button
          v-if="file.error"
          type="button"
          class="p-1 text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-500 transition-colors cursor-pointer"
          aria-label="Retry upload"
          @click="upload('files', file)"
        >
          <UIcon
            name="i-lucide-rotate-cw"
            class="block w-4 h-4"
          />
        </button>
        <button
          v-else
          type="button"
          class="p-1 text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-500 transition-colors cursor-pointer"
          aria-label="Remove file"
          @click="remove('files', file.id)"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-4 h-4"
          />
        </button>
      </div>
    </div>

    <!-- Actions -->
    <div class="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
      <button
        type="button"
        class="px-4 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
        @click="cancel"
      >
        Cancel
      </button>
      <button
        type="submit"
        :disabled="!isValid || submitting"
        class="px-4 py-2 text-sm bg-primary-blue text-white rounded-lg hover:bg-primary-blue/90 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium"
      >
        Post
      </button>
    </div>
  </form>
</template>
