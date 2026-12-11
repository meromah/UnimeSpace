<script setup lang="ts">
// Shown instead of a feed's empty state when ?page=N is past the last page.
// The API sends no totals, so the only safe way back is the first page.
const props = defineProps<{ page: number, queryKey?: string }>()

const route = useRoute()
const firstPage = computed(() => ({ query: { ...route.query, [props.queryKey ?? 'page']: undefined } }))
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16 px-4">
    <h3 class="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
      Nothing on page {{ page }}
    </h3>
    <NuxtLink
      :to="firstPage"
      class="text-sm font-medium text-primary-blue dark:text-neutral-100 underline"
    >
      Back to the first page
    </NuxtLink>
  </div>
</template>
