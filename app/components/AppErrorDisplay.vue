<script setup lang="ts">
// 1:1 port of ErrorDisplay.jsx.
const props = withDefaults(defineProps<{
  error?: unknown
  title?: string
}>(), {
  error: undefined,
  title: 'Something went wrong'
})

const parts = computed(() => {
  const error = props.error
  if (!error) return { status: undefined, message: undefined }
  if (typeof error === 'string') return { status: undefined, message: error }
  const e = error as { status?: number, statusCode?: number, data?: { message?: string, error?: string } }
  return {
    status: e.status ?? e.statusCode,
    message: e.data?.message ?? e.data?.error
  }
})
</script>

<template>
  <div class="flex min-h-[40vh] items-center justify-center">
    <div class="mx-4 w-full max-w-xl rounded-lg border border-rose-100 dark:border-rose-700 bg-rose-50 dark:bg-transparent p-5">
      <div class="flex items-start gap-3">
        <UIcon
          name="i-lucide-circle-alert"
          class="mt-0.5 h-6 w-6 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div class="flex-1">
          <h2 class="text-base font-semibold text-rose-800 dark:text-neutral-100">
            {{ title }}
          </h2>
          <p class="mt-1 text-sm text-rose-700 dark:text-neutral-200">
            {{ parts.message || 'An unexpected error occurred. Please try again.' }}
          </p>
          <p
            v-if="parts.status !== undefined"
            class="mt-2 text-xs text-rose-600 dark:text-rose-300"
          >
            Status: {{ parts.status }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
