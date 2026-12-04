<script setup lang="ts">
// 1:1 port of EditCommunity.jsx (EditBoard / EditDesc): images, name with
// availability check, description. Only the author gets the form.
const props = defineProps<{
  kind: 'board' | 'desc'
  name: string
}>()

const api = useApi()
const auth = useAuthStore()
const { show: showToast, remove: removeToast } = useAppToast()

const isBoard = computed(() => props.kind === 'board')
const label = computed(() => (isBoard.value ? 'Board' : 'Desc'))
const plural = computed(() => (isBoard.value ? 'boards' : 'descs'))
const base = computed(() => `/${plural.value}/${props.name}`)

const { data, error, refresh } = await useAsyncData(
  `community-edit-${props.kind}-${props.name}`,
  () => api<{ data: Board | Desc }>(base.value)
)
const community = computed(() => data.value?.data ?? null)
const status = computed(() => (error.value as { statusCode?: number } | null)?.statusCode)
const isOwner = computed(() => !!community.value && auth.user?.username === community.value.author?.username)

useSeoMeta({ title: () => `Edit ${label.value}` })

const communityName = ref('')
const description = ref('')
watch(community, (c) => {
  if (c) {
    communityName.value = c.name
    description.value = c.description ?? ''
  }
}, { immediate: true })

const isNameValid = ref(false)
const isImageUploading = ref(false)
const saving = ref(false)
const isFormValid = computed(() => isNameValid.value && description.value.trim().length > 0)

let specialCharToastId: number | null = null
function onSpecialCharDetected(has: boolean) {
  if (has && specialCharToastId === null) {
    specialCharToastId = showToast([
      { text: 'Oops!', strong: true },
      { text: ' Some special characters aren\'t allowed. Please use only ' },
      { text: 'letters, numbers, dashes (-), or underscores (_).', strong: true }
    ], 'error')
  } else if (!has && specialCharToastId !== null) {
    removeToast(specialCharToastId)
    specialCharToastId = null
  }
}

// React: upload to /files/{kind}s/{name}/{slot} → hash, then POST the hash.
async function uploadTo(slot: 'avatar' | 'banner', file: File) {
  const form = new FormData()
  form.append('files[]', file)
  const res = await api<{ hash?: string, data?: { hash?: string } }>(`/files/${plural.value}/${props.name}/${slot}`, { method: 'POST', body: form })
  return res.hash || res.data?.hash
}
function setImage(slot: 'avatar' | 'banner', hash: string) {
  return api(`${base.value}/${slot}`, { method: 'POST', body: { file_hashes: [hash] } })
}
function deleteImage(slot: 'avatar' | 'banner') {
  return api(`${base.value}/${slot}`, { method: 'DELETE' })
}

async function submit() {
  const newName = communityName.value.trim()
  const newDescription = description.value.trim()
  if (!newName || !newDescription) return
  saving.value = true
  try {
    await api(base.value, { method: 'PUT', body: { name: newName, description: newDescription } })
    showToast(`${label.value} updated successfully!`, 'success')
    setTimeout(() => navigateTo(`/${plural.value}/${newName}`, { replace: true }), 1500)
  } catch (err) {
    showToast(apiErrorMessage(err), 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppNotFound v-if="status === 404 || status === 403" />
  <AppErrorDisplay
    v-else-if="error"
    :error="error"
  />
  <AppNotFound v-else-if="community && !isOwner" />
  <div
    v-else-if="community"
    class="relative min-h-screen bg-primary-bg dark:bg-neutral-950"
  >
    <div class="max-w-2xl w-full mx-auto px-4 py-8">
      <div class="text-center p-2 md:p-6">
        <!-- React's from-blue-600 to-indigo-600 (stock indigo written out: main.css repoints indigo-*) -->
        <h1 class="text-3xl font-bold bg-gradient-to-r from-blue-600 to-[oklch(51.1%_0.262_276.966)] dark:from-blue-400 dark:to-[oklch(67.3%_0.182_276.935)] bg-clip-text text-transparent mb-2">
          Edit {{ label }}
        </h1>
        <p class="text-slate-600 dark:text-neutral-300">
          Update {{ label.toLowerCase() }} information and images
        </p>
      </div>

      <form
        class="bg-white dark:bg-neutral-900 rounded-lg border border-slate-200 dark:border-neutral-700"
        @submit.prevent="submit"
      >
        <div class="p-6 space-y-6">
          <ImageUploadManager
            :avatar="community.avatar"
            :banner="community.banner"
            :upload-avatar="(file: File) => uploadTo('avatar', file)"
            :upload-banner="(file: File) => uploadTo('banner', file)"
            :update-avatar="(hash: string) => setImage('avatar', hash)"
            :update-banner="(hash: string) => setImage('banner', hash)"
            :delete-avatar="() => deleteImage('avatar')"
            :delete-banner="() => deleteImage('banner')"
            :avatar-alt="`${label} avatar`"
            :banner-alt="`${label} banner`"
            @error="(message: string) => showToast(message, 'error')"
            @uploading="(v: boolean) => isImageUploading = v"
            @changed="refresh()"
          />

          <NameAvailabilityInput
            v-model="communityName"
            :check-url="isBoard ? '/boards/isBoardNameAvailable' : '/descs/isNameAvailable'"
            :label="`${label} Name`"
            :placeholder="isBoard ? 'e.g., Study-Resources, Design-Inspirations' : 'e.g., Math-Quiz, Science-Test'"
            :url-prefix="isBoard ? 'b/' : 'd/'"
            :original-name="community.name"
            allow-uppercase
            @validation-change="(v: boolean) => isNameValid = v"
            @special-char-detected="onSpecialCharDetected"
          />

          <div class="flex flex-col gap-2">
            <label class="font-medium text-neutral-800 dark:text-neutral-100">
              Description *
            </label>
            <textarea
              v-model="description"
              :placeholder="isBoard ? 'What is this board about?' : 'What is this desc about?'"
              class="w-full min-h-[120px] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition resize-y"
              rows="4"
              required
            />
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 px-6 py-4 border-t border-neutral-200 dark:border-neutral-700">
          <button
            type="button"
            :disabled="saving || isImageUploading"
            class="px-4 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            @click="navigateTo(base)"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!isFormValid || saving || isImageUploading"
            class="px-4 py-2 text-sm bg-primary-blue text-white rounded-lg hover:bg-primary-blue/90 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
