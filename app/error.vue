<script setup lang="ts">
const props = defineProps<{
  error: { statusCode: number, statusMessage?: string, message?: string }
}>()

const isNotFound = computed(() => props.error?.statusCode === 404)

useSeoMeta({
  title: isNotFound.value ? 'Page not found' : 'Something went wrong'
})

function handleClear() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <UApp>
    <UContainer class="min-h-screen flex flex-col items-center justify-center text-center gap-4">
      <UIcon
        :name="isNotFound ? 'i-lucide-file-question' : 'i-lucide-triangle-alert'"
        class="size-16 text-muted"
      />
      <h1 class="text-3xl font-bold">
        {{ isNotFound ? 'Page not found' : 'Something went wrong' }}
      </h1>
      <p class="text-muted max-w-md">
        {{ isNotFound
          ? "The page you're looking for doesn't exist or may have been moved."
          : (error?.statusMessage || error?.message || 'An unexpected error occurred.') }}
      </p>
      <UButton
        icon="i-lucide-home"
        @click="handleClear"
      >
        Back to home
      </UButton>
    </UContainer>
  </UApp>
</template>
