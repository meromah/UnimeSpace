<script setup lang="ts">
// Step indicator shared by Register.jsx and ResetPassword.jsx (copied inline
// in both React pages). The progress width formula is React's
// ((step - 1) / 2) * 100% for both pages, including the two-step reset page.
defineProps<{
  step: number
  steps: {
    label: string
    // Classes for the circle when the step isn't reached yet. React used
    // different ones per step (register's steps 2-3 had no dark variants).
    inactiveClass?: string
  }[]
}>()

const defaultInactive = 'bg-gray-200 dark:bg-neutral-700 text-gray-500 dark:text-neutral-400'
</script>

<template>
  <div class="mb-8">
    <div class="flex items-center justify-between relative">
      <div class="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 dark:bg-neutral-700 -z-10 dark:z-0" />
      <div
        class="absolute top-5 left-0 h-0.5 bg-primary-yellow transition-all duration-500 ease-out -z-10 dark:z-0"
        :style="{ width: `${((step - 1) / 2) * 100}%` }"
      />

      <div
        v-for="(s, i) in steps"
        :key="s.label"
        class="flex flex-col items-center flex-1 dark:z-10"
      >
        <div
          class="w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300"
          :class="step >= i + 1 ? 'bg-primary-yellow text-neutral-900 shadow-md' : (s.inactiveClass ?? defaultInactive)"
        >
          <UIcon
            v-if="step > i + 1 && i < steps.length - 1"
            name="i-lucide-check"
            class="block w-5 h-5"
          />
          <template v-else>
            {{ i + 1 }}
          </template>
        </div>
        <span
          class="text-xs mt-2 font-medium transition-colors"
          :class="step === i + 1 ? 'text-neutral-900 dark:text-neutral-100' : 'text-gray-500 dark:text-neutral-400'"
        >
          {{ s.label }}
        </span>
      </div>
    </div>
  </div>
</template>
