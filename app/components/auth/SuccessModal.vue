<script setup lang="ts">
// 1:1 port of pages/main/components/SuccessModal.jsx: shows for 2s, then
// replaces the current page with `path`. (The React classes `animate-fadeIn`
// and `animate-scale-in` had no keyframes there, so there is no animation.)
const props = defineProps<{
  header: string
  message: string
  path: string
}>()

const emit = defineEmits<{ close: [] }>()

onMounted(() => {
  const timer = setTimeout(() => {
    emit('close')
    navigateTo(props.path, { replace: true })
  }, 2000)
  onBeforeUnmount(() => clearTimeout(timer))
})
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/10 dark:bg-black/50 backdrop-blur-md border border-white/20 dark:border-neutral-700/50">
    <div class="bg-white dark:bg-neutral-900 rounded-2xl border border-primary-blue dark:border-blue-400 p-8 max-w-sm w-full shadow-2xl">
      <div class="text-center">
        <div class="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
          <UIcon
            name="i-lucide-circle-check"
            class="block w-8 h-8 text-green-500 dark:text-green-400"
          />
        </div>
        <h2 class="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
          {{ header }}
        </h2>
        <p class="text-neutral-600 dark:text-neutral-300 mb-6">
          {{ message }}
        </p>
        <div class="flex justify-center">
          <UIcon
            name="i-lucide-loader-2"
            class="block animate-spin h-6 w-6 text-primary-yellow"
          />
        </div>
      </div>
    </div>
  </div>
</template>
