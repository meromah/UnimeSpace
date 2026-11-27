<script setup lang="ts">
useSeoMeta({
  title: 'Boards',
  description: 'Discover communities and discussions on Unime Space.'
})

const boards = useBoards()
const auth = useAuthStore()

const search = ref('')
const sort = ref<'latest' | 'popular'>('latest')
const page = ref(1)

const { data, refresh, status } = await useAsyncData(
  'boards-index',
  () => {
    if (search.value.trim()) {
      return boards.search(search.value.trim(), { page: page.value, limit: 24 })
    }
    return boards.list({ [sort.value]: true, page: page.value, limit: 24 })
  },
  { watch: [sort, page] }
)

const debouncedRefresh = useDebounceFn(() => {
  page.value = 1
  refresh()
}, 350)

watch(search, debouncedRefresh)

const subscribedSet = computed(() => new Set(data.value?.subscribed ?? []))
</script>

<template>
  <UContainer class="py-8 space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">
          Boards
        </h1>
        <p class="text-muted text-sm">
          Communities to discuss, share, and ask questions.
        </p>
      </div>
      <UButton
        :to="auth.isLoggedIn ? '/boards/create' : '/login?redirect=/boards/create'"
        icon="i-lucide-plus"
      >
        Create board
      </UButton>
    </div>

    <div class="flex flex-col sm:flex-row gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Search boards..."
        class="flex-1"
      />
      <UTabs
        v-model="sort"
        :items="[{ label: 'Latest', value: 'latest' }, { label: 'Popular', value: 'popular' }]"
        class="w-fit"
      />
    </div>

    <div
      v-if="status === 'pending'"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 6"
        :key="i"
        class="h-32"
      />
    </div>
    <div
      v-else-if="data?.data?.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <BlogBoardCard
        v-for="board in data.data"
        :key="board.id"
        :board="board"
        :subscribed="subscribedSet.has(board.id)"
      />
    </div>
    <UAlert
      v-else
      icon="i-lucide-info"
      title="No boards found"
      description="Try a different search, or create the first one."
    />
  </UContainer>
</template>
