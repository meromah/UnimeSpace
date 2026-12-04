<script setup lang="ts">
// 1:1 port of DeleteModal.jsx (used by DeletePostModal, DeleteCommentModal,
// DeleteBoardModal, DeleteDescModal). `confirm` performs the request.
const props = withDefaults(defineProps<{
  open: boolean
  confirm: () => Promise<unknown>
  itemType?: string
  errorTitle?: string
}>(), {
  itemType: 'item',
  errorTitle: undefined
})

const emit = defineEmits<{ close: [], success: [] }>()

const deleting = ref(false)
const error = ref<unknown>(null)
const success = ref(false)

function close() {
  if (deleting.value) return
  error.value = null
  success.value = false
  emit('close')
}

useModalBehavior(() => props.open, close, () => !deleting.value)

watch(() => props.open, (open) => {
  if (open) {
    error.value = null
    success.value = false
  }
})

async function onConfirm() {
  error.value = null
  success.value = false
  deleting.value = true
  try {
    await props.confirm()
    success.value = true
    emit('success')
    setTimeout(() => emit('close'), 500)
  } catch (err) {
    console.error(`Failed to delete ${props.itemType}:`, err)
    error.value = err
  } finally {
    deleting.value = false
  }
}

const capitalized = computed(() => props.itemType.charAt(0).toUpperCase() + props.itemType.slice(1))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/10 backdrop-blur-sm cursor-default"
      @click.stop="close"
    >
      <div
        class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full mx-4 relative"
        @click.stop
      >
        <button
          type="button"
          :disabled="deleting"
          class="absolute top-4 right-4 text-neutral-400 dark:text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600 rounded-full p-1 cursor-pointer disabled:opacity-50"
          aria-label="Close modal"
          @click="close"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>

        <div
          v-if="success"
          class="p-6 my-8"
        >
          <div class="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
            <p class="text-sm text-green-800 dark:text-green-200">
              {{ capitalized }} deleted successfully.
            </p>
          </div>
        </div>
        <div
          v-else-if="error"
          class="p-6"
        >
          <AppErrorDisplay
            :error="error"
            :title="errorTitle || `Failed to delete ${itemType}`"
          />
        </div>
        <div
          v-else
          class="p-6"
        >
          <div class="mb-4">
            <h2 class="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              Delete {{ itemType }}
            </h2>
            <p class="text-sm text-neutral-500 dark:text-neutral-400 mt-2">
              This action cannot be undone. The {{ itemType }} will be
              permanently removed.
            </p>
          </div>

          <div class="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-700">
            <button
              type="button"
              :disabled="deleting"
              class="px-4 py-2 text-neutral-700 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-neutral-100 font-medium transition-colors disabled:opacity-50 cursor-pointer"
              @click="close"
            >
              Cancel
            </button>
            <button
              type="button"
              :disabled="deleting"
              class="px-6 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-800 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
              @click="onConfirm"
            >
              {{ deleting ? 'Deleting...' : 'Delete' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
