<script setup lang="ts">
// The user's unpublished tests, from every board. Without this list a draft can
// only be reopened by its URL: boards list published tests only.
definePageMeta({ middleware: 'auth' })
useSeoMeta({ title: 'Test drafts' })

const api = useApi()

const { data, error } = await useAsyncData(
  'my-test-drafts',
  () => api<{ data: Test[] }>('/tests/drafts')
)

// newest first (the API returns them unordered)
const drafts = computed(() => [...(data.value?.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)))
</script>

<template>
  <AppErrorDisplay
    v-if="error"
    :error="error"
  />
  <div
    v-else
    class="flex flex-col gap-4 max-w-3xl mx-auto p-4 md:p-6"
  >
    <h1 class="text-2xl font-medium text-neutral-900 dark:text-neutral-100">
      Test drafts
    </h1>

    <ul
      v-if="drafts.length"
      class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 divide-y divide-neutral-200 dark:divide-neutral-700"
    >
      <li
        v-for="draft in drafts"
        :key="draft.id"
      >
        <NuxtLink
          :to="`/boards/${draft.board?.name}/tests/${draft.id}/edit`"
          class="block p-4 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
        >
          <h2 class="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {{ draft.title }}
          </h2>
          <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            b/{{ draft.board?.name }} · {{ draft.questions_count }} questions · <RelativeTime :date="draft.created_at" />
          </p>
        </NuxtLink>
      </li>
    </ul>
    <p
      v-else
      class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 p-8 text-center text-sm text-neutral-600 dark:text-neutral-300"
    >
      No drafts. A test you create stays here until you publish it.
    </p>
  </div>
</template>
