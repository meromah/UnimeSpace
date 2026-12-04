<script setup lang="ts">
// 1:1 port of ReportModal.jsx: POST /reports { target_id, target_type, reason }.
// After success the API's message is shown and the modal closes after 5s.
const REPORT_REASONS = [
  'Spam',
  'Harassment or bullying',
  'Hate speech',
  'Inappropriate content',
  'Copyright violation',
  'Misinformation',
  'Other'
]

const props = withDefaults(defineProps<{
  open: boolean
  targetId?: number | null
  itemType?: string
}>(), {
  targetId: null,
  itemType: 'post'
})

const emit = defineEmits<{ close: [] }>()

const api = useApi()
const auth = useAuthStore()
const { show: showToast } = useAppToast()

const selectedReason = ref('')
const otherReason = ref('')
const loading = ref(false)
const successMessage = ref<string | null>(null)
let closeTimer: ReturnType<typeof setTimeout> | undefined

const label = computed(() => (['post', 'comment', 'user', 'board', 'desc', 'test'].includes(props.itemType) ? props.itemType : 'item'))
const isOther = computed(() => selectedReason.value === 'Other')
const canSubmit = computed(() => !!selectedReason.value && !(isOther.value && !otherReason.value.trim()) && !loading.value)

function close() {
  if (!loading.value) emit('close')
}

useModalBehavior(() => props.open, close, () => !loading.value)

watch(() => props.open, (open) => {
  if (!open) {
    selectedReason.value = ''
    otherReason.value = ''
    successMessage.value = null
    clearTimeout(closeTimer)
  }
})

async function submit() {
  if (!canSubmit.value) return
  if (!auth.isLoggedIn) return navigateTo('/login')
  loading.value = true
  try {
    const res = await api<{ message?: string }>('/reports', {
      method: 'POST',
      body: {
        target_id: props.targetId,
        target_type: props.itemType,
        reason: isOther.value ? otherReason.value.trim() : selectedReason.value
      }
    })
    successMessage.value = res?.message || 'Report submitted.'
    closeTimer = setTimeout(() => emit('close'), 5000)
  } catch (error) {
    console.error(error)
    showToast(apiErrorMessage(error), 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm cursor-default"
      @click.stop="close"
    >
      <div
        v-if="successMessage"
        class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full mx-4 relative"
      >
        <button
          type="button"
          :disabled="loading"
          class="absolute top-4 right-4 text-gray-400 dark:text-neutral-400 hover:text-gray-600 dark:hover:text-neutral-200 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-neutral-600 rounded-full p-1 cursor-pointer disabled:opacity-50"
          aria-label="Close modal"
          @click.stop="close"
        >
          <UIcon
            name="i-lucide-x"
            class="block w-5 h-5"
          />
        </button>
        <div class="px-6 pt-6 pb-4">
          <h2 class="text-xl font-bold text-gray-900 dark:text-neutral-100">
            Report {{ label }}
          </h2>
          <p class="text-sm text-gray-500 dark:text-neutral-400">
            {{ successMessage }}
          </p>
        </div>
      </div>

      <div
        v-else
        class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full mx-4 relative"
        @click.stop
      >
        <button
          type="button"
          :disabled="loading"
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
            Report {{ label }}
          </h2>
          <p class="text-sm text-gray-500 dark:text-neutral-400 mt-1">
            Help us understand what's wrong with this {{ label }}
          </p>
        </div>

        <form
          class="p-6"
          @submit.prevent.stop="submit"
        >
          <div class="space-y-3">
            <label
              v-for="reason in REPORT_REASONS"
              :key="reason"
              class="flex items-center gap-3 cursor-pointer transition-colors"
            >
              <input
                v-model="selectedReason"
                type="radio"
                name="reportReason"
                :value="reason"
                :disabled="loading"
                class="w-4 h-4 text-blue-600 cursor-pointer"
              >
              <span class="text-sm text-gray-700 dark:text-neutral-200 flex-1">{{ reason }}</span>
            </label>
          </div>

          <div
            v-if="isOther"
            class="mt-4"
          >
            <label class="flex flex-col gap-2">
              <span class="text-sm font-medium text-gray-700 dark:text-neutral-200">
                Please provide more details
              </span>
              <input
                v-model="otherReason"
                type="text"
                placeholder="Describe the issue..."
                class="w-full px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition"
                :disabled="loading"
                :required="isOther"
              >
            </label>
          </div>

          <div class="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-neutral-700">
            <button
              type="button"
              :disabled="loading"
              class="px-4 py-2 text-gray-700 dark:text-neutral-200 hover:text-gray-900 dark:hover:text-neutral-100 font-medium transition-colors disabled:opacity-50 cursor-pointer"
              @click="close"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="!canSubmit"
              class="px-6 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-800 disabled:bg-gray-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
            >
              {{ loading ? 'Submitting...' : 'Submit report' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
