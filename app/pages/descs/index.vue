<script setup lang="ts">
useSeoMeta({ title: 'Discover coding tests' })

const api = useApi()
const route = useRoute()
const router = useRouter()

const search = ref((route.query.search as string) ?? '')
const sort = ref<'latest' | 'popular'>('latest')

const { data, status, refresh } = await useAsyncData(
  () => `descs-${search.value}-${sort.value}`,
  () => {
    if (search.value) {
      return api<{ data: Desc[] }>('/descs/search', { query: { search: search.value, limit: 24 } })
    }
    return api<{ data: Desc[] }>('/descs', { query: { limit: 24, [sort.value]: true } })
  },
  { watch: [search, sort] }
)

const debouncedUpdateQuery = useDebounceFn(() => {
  router.replace({ query: { ...route.query, search: search.value || undefined } })
}, 300)

watch(search, debouncedUpdateQuery)
</script>

<template>
  <UContainer class="py-8 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">
          Coding tests
        </h1>
        <p class="text-muted text-sm">
          Browse desc communities and take LeetCode-style tests.
        </p>
      </div>
      <UButton
        to="/descs/create"
        icon="i-lucide-plus"
      >
        New desc
      </UButton>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Search descs..."
        class="max-w-sm"
      />
      <USelect
        v-model="sort"
        :items="[{ label: 'Latest', value: 'latest' }, { label: 'Most popular', value: 'popular' }]"
        class="w-40"
      />
    </div>

    <div
      v-if="status === 'pending'"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <USkeleton
        v-for="i in 6"
        :key="i"
        class="h-36"
      />
    </div>
    <div
      v-else-if="data?.data?.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <TestDescCard
        v-for="desc in data.data"
        :key="desc.id"
        :desc="desc"
      />
    </div>
    <UAlert
      v-else
      icon="i-lucide-info"
      color="neutral"
      variant="subtle"
      title="No descs found"
      description="Try a different search, or create the first one."
    />
  </UContainer>
</template>
