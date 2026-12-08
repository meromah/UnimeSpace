<script setup lang="ts">
// 1:1 port of EditPostModal.jsx: edits a post's title/body or a test's
// title/description in place.
const props = defineProps<{
  open: boolean
  item: { id: number, title: string, body?: string | null, description?: string | null }
  community: string
  itemType: 'post' | 'test'
}>()

const emit = defineEmits<{ close: [], saved: [] }>()

const api = useApi()
const { show: showToast } = useAppToast()

const title = ref('')
const body = ref('')
const saving = ref(false)
const bodyRef = useTemplateRef('bodyRef')

function resizeBody() {
  const el = bodyRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

watch(() => props.open, (open) => {
  if (open) {
    title.value = props.item.title || ''
    body.value = props.item.body || props.item.description || ''
    nextTick(resizeBody)
  }
}, { immediate: true })
watch(body, () => nextTick(resizeBody))

function close() {
  if (!saving.value) emit('close')
}

useModalBehavior(() => props.open, close, () => !saving.value)

async function submit() {
  if (!title.value.trim() || !body.value.trim()) return
  saving.value = true
  try {
    if (props.itemType === 'post') {
      await api(`/boards/${props.community}/posts/${props.item.id}`, {
        method: 'PUT',
        body: { title: title.value.trim(), body: body.value.trim() }
      })
    } else {
      await api(`/boards/${props.community}/tests/${props.item.id}`, {
        method: 'PUT',
        body: { title: title.value.trim(), description: body.value.trim() }
      })
    }
    emit('saved')
    emit('close')
  } catch (error) {
    console.error('Failed to update post:', error)
    showToast(apiErrorMessage(error), 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/10 dark:bg-black/50 backdrop-blur-sm cursor-default"
      @click.stop="close"
    >
      <div
        class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto mx-4 relative"
        @click.stop
      >
        <button
          type="button"
          :disabled="saving"
          class="absolute top-4 right-4 text-gray-400 dark:text-neutral-400 hover:text-gray-600 dark:hover:text-neutral-200 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-neutral-600 rounded-full p-1 cursor-pointer disabled:opacity-50"
          aria-label="Close modal"
          @click="close"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>

        <div class="px-6 pt-6 pb-4 border-b border-gray-200 dark:border-neutral-700">
          <h2 class="text-xl font-bold text-gray-900 dark:text-neutral-100">
            Edit {{ itemType }}
          </h2>
          <p class="text-sm text-gray-500 dark:text-neutral-400 mt-1">
            Update your {{ itemType }} title and content
          </p>
        </div>

        <form
          class="p-6"
          @submit.prevent.stop="submit"
        >
          <div class="space-y-4">
            <label class="flex flex-col gap-2">
              <span class="font-medium text-neutral-800 dark:text-neutral-100">Title *</span>
              <input
                v-model="title"
                type="text"
                placeholder="Post title"
                class="w-full px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition"
                required
                :disabled="saving"
                maxlength="200"
              >
            </label>

            <label class="flex flex-col gap-2">
              <span class="font-medium text-neutral-800 dark:text-neutral-100">
                {{ itemType === 'post' ? 'Post Body *' : 'Test Description *' }}
              </span>
              <textarea
                ref="bodyRef"
                v-model="body"
                rows="1"
                placeholder="What's on your mind?"
                class="w-full min-h-[33vh] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition resize-none overflow-auto"
                style="overflow: hidden; resize: none"
                required
                :disabled="saving"
                maxlength="5000"
              />
              <div class="flex justify-between items-center">
                <span class="text-xs text-gray-500 dark:text-neutral-400">
                  {{ body.length }}/5000 characters
                </span>
              </div>
            </label>
          </div>

          <div class="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-neutral-700">
            <button
              type="button"
              :disabled="saving"
              class="px-4 py-2 text-gray-700 dark:text-neutral-200 hover:text-gray-900 dark:hover:text-neutral-100 font-medium transition-colors disabled:opacity-50 cursor-pointer"
              @click="close"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="!title.trim() || !body.trim() || saving"
              class="px-6 py-2 bg-primary-blue dark:bg-blue-500 text-white rounded-lg hover:bg-primary-blue/90 dark:hover:bg-blue-600 disabled:bg-gray-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
            >
              {{ saving ? 'Saving...' : 'Save changes' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
