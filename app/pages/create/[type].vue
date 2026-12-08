<script setup lang="ts">
// "Create new > Post / Test": a post or test lives on a board, so pick one
// here, then go to that board's create form.
definePageMeta({
  middleware: 'auth',
  validate: route => route.params.type === 'post' || route.params.type === 'test'
})

const route = useRoute()
const boards = useBoards()

const type = computed(() => (route.params.type === 'test' ? 'test' : 'post'))
useSeoMeta({ title: () => `New ${type.value}` })

// Joined boards include your own: creating a board subscribes you to it.
// 100 is the most the API returns at once; the rest are reachable through /boards.
const { data, error } = await useAsyncData(
  'create-board-picker',
  () => boards.mySubscriptions({ limit: 100 })
)

const filter = ref('')
const matches = computed(() => {
  const q = filter.value.trim().toLowerCase()
  return (data.value?.data ?? []).filter(b => b.name.toLowerCase().includes(q))
})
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
    <div>
      <h1 class="text-2xl font-medium text-neutral-900 dark:text-neutral-100">
        New {{ type }}
      </h1>
      <p class="text-sm text-neutral-600 dark:text-neutral-300">
        Choose the board for your {{ type }}.
      </p>
    </div>

    <template v-if="data?.data.length">
      <UInput
        v-model="filter"
        icon="i-lucide-search"
        placeholder="Filter your boards"
        aria-label="Filter your boards"
      />
      <ul
        v-if="matches.length"
        class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 divide-y divide-neutral-200 dark:divide-neutral-700"
      >
        <li
          v-for="board in matches"
          :key="board.id"
        >
          <NuxtLink
            :to="`/boards/${board.name}/${type}s/create`"
            class="block p-4 text-sm font-medium text-neutral-900 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
          >
            b/{{ board.name }}
          </NuxtLink>
        </li>
      </ul>
      <p
        v-else
        class="text-sm text-neutral-600 dark:text-neutral-300"
      >
        None of your boards match.
      </p>
    </template>
    <p
      v-else
      class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 p-8 text-center text-sm text-neutral-600 dark:text-neutral-300"
    >
      You have not joined any board yet.
    </p>

    <p class="text-sm text-neutral-600 dark:text-neutral-300">
      Not here?
      <NuxtLink
        to="/boards"
        class="font-medium text-primary-blue dark:text-neutral-100 underline"
      >
        Browse all boards
      </NuxtLink>
      and create the {{ type }} from the board's page.
    </p>
  </div>
</template>
