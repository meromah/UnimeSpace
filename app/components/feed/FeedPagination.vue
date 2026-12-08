<script setup lang="ts">
// Previous / Page N / Next under a feed. Styled like the members page pager
// (CommunityMembers.jsx), the only pager the React app had.
const props = defineProps<{
  page: number
  hasMore: boolean
  totalPages?: number | null
  /** URL query key holding the page number (comments use `cpage`). */
  queryKey?: string
}>()

const route = useRoute()

const hasNext = computed(() => (props.totalPages ? props.page < props.totalPages : props.hasMore))
function to(page: number) {
  return { query: { ...route.query, [props.queryKey ?? 'page']: page > 1 ? String(page) : undefined } }
}
const buttonClass = 'px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800'
const disabledClass = 'px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md opacity-40 cursor-not-allowed'
</script>

<template>
  <nav
    v-if="page > 1 || hasNext"
    class="mt-6 mb-6 px-4 md:px-6 flex items-center justify-between"
    aria-label="Pagination"
  >
    <NuxtLink
      v-if="page > 1"
      :to="to(page - 1)"
      rel="prev"
      aria-current="false"
      :class="buttonClass"
    >
      Previous
    </NuxtLink>
    <span
      v-else
      :class="disabledClass"
      aria-disabled="true"
    >Previous</span>

    <span class="text-sm text-neutral-600 dark:text-neutral-400">
      Page {{ page }}<template v-if="totalPages"> of {{ totalPages }}</template>
    </span>

    <NuxtLink
      v-if="hasNext"
      :to="to(page + 1)"
      rel="next"
      aria-current="false"
      :class="buttonClass"
    >
      Next
    </NuxtLink>
    <span
      v-else
      :class="disabledClass"
      aria-disabled="true"
    >Next</span>
  </nav>
</template>
