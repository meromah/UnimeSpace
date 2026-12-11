<script setup lang="ts">
// 1:1 port of ExploreBoards.jsx (React /b/all):
// All / My boards / Subscribed, kept in ?sort=, with Join / Joined per row,
// one page at a time (?page=N).
// ?search= is extra: the sidebar search box still lands here until the
// React /search page is ported.
const api = useApi()
const boards = useBoards()
const auth = useAuthStore()
const route = useRoute()

const SORT_OPTIONS = computed(() => [
  { id: 'all', label: 'All', requiresAuth: false, emptyTitle: 'Nothing yet here!', emptyMessage: 'Be the first to create a board!' },
  { id: 'my', label: 'My boards', requiresAuth: true, emptyTitle: 'No boards you created yet!', emptyMessage: 'Boards you create show up here.' },
  { id: 'subscribed', label: 'Subscribed', requiresAuth: true, emptyTitle: 'No subscribed board yet!', emptyMessage: 'Subscribe to boards, then you can see them in here.' }
])

const search = computed(() => (typeof route.query.search === 'string' ? route.query.search.trim() : ''))
const sort = computed({
  get: () => {
    const q = route.query.sort
    const found = SORT_OPTIONS.value.find(o => o.id === q)
    if (!found || (found.requiresAuth && !auth.isLoggedIn)) return 'all'
    return found.id
  },
  set: (value: string) => {
    router.replace({ query: { ...route.query, sort: value, search: undefined, page: undefined } })
  }
})
const tabs = computed(() => SORT_OPTIONS.value.filter(o => !o.requiresAuth || auth.isLoggedIn))
// Links, so a filter can be opened in a new tab; picking one leaves the search.
function tabLink(id: string) {
  return { query: { sort: id === 'all' ? undefined : id } }
}
const current = computed(() => SORT_OPTIONS.value.find(o => o.id === sort.value)!)

type Row = Board & { author?: AuthorRef | null }

const LIMIT = 50
const page = computed(() => Math.max(1, Math.floor(Number(route.query.page)) || 1))

const { data, status, error, refresh } = await useAsyncData(
  () => `explore-boards-${sort.value}-${search.value}-${page.value}`,
  () => {
    const path = search.value
      ? '/boards/search'
      : sort.value === 'my' ? '/boards/my' : sort.value === 'subscribed' ? '/me/board-subscriptions' : '/boards'
    return api<{ data: Row[], subscribed?: number[] }>(path, {
      query: { search: search.value || undefined, page: page.value, limit: LIMIT }
    })
  },
  { watch: [sort, search, page] }
)

const rows = computed(() => data.value?.data ?? [])
// The API sends no total: a full page means there may be another one, and an
// exact count is only known when everything fits on the first page.
const hasMore = computed(() => rows.value.length >= LIMIT)
const countLabel = computed(() => {
  const n = rows.value.length
  if (page.value === 1 && !hasMore.value) return `${n} ${n === 1 ? 'board' : 'boards'}`
  const first = (page.value - 1) * LIMIT + 1
  return n ? `Boards ${first}–${first + n - 1}` : ''
})
if (import.meta.client) {
  watch(page, () => window.scrollTo({ top: 0 }))
}

// Local Join state, seeded from the response.
const subscribedIds = ref(new Set<number>())
watch(data, (v) => {
  subscribedIds.value = new Set(v?.subscribed ?? [])
}, { immediate: true })
function isJoined(row: Row) {
  return subscribedIds.value.has(row.id) || (sort.value === 'subscribed' && !search.value)
}
const pendingId = ref<number | null>(null)

async function toggle(row: Row) {
  if (!auth.isLoggedIn) return navigateTo('/login')
  if (auth.user?.id === row.author?.id) return
  const joined = isJoined(row)
  pendingId.value = row.id
  try {
    await boards.setSubscribed(row.name, !joined)
    const next = new Set(subscribedIds.value)
    if (joined) next.delete(row.id)
    else next.add(row.id)
    subscribedIds.value = next
    // re-fetch rather than drop the row: the next page's first board moves up
    if (joined && sort.value === 'subscribed') await refresh()
  } catch (err) {
    console.error(`Failed to ${joined ? 'unsubscribe' : 'subscribe'}:`, err)
  } finally {
    pendingId.value = null
  }
}

useSeoMeta({ title: 'Explore Boards' })
</script>

<template>
  <!-- ExploreCommunitySkeleton -->
  <div
    v-if="status === 'pending' && !data"
    class="max-w-5xl mx-auto p-4 md:p-6"
  >
    <div class="mb-4">
      <div class="h-8 w-64 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
    </div>
    <div class="space-y-3">
      <div
        v-for="i in 5"
        :key="i"
        class="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded p-4"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3 flex-1">
            <div class="w-12 h-12 bg-neutral-200 dark:bg-neutral-700 rounded-full animate-pulse" />
            <div class="flex-1">
              <div class="h-4 w-32 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-2" />
              <div class="h-3 w-full bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
            </div>
          </div>
          <div class="w-20 h-8 bg-neutral-200 dark:bg-neutral-700 rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  </div>

  <div
    v-else-if="error"
    class="max-w-5xl mx-auto p-4 md:p-6"
  >
    <div class="bg-white dark:bg-neutral-900 rounded border border-neutral-300 dark:border-neutral-700 p-8 text-center">
      <h3 class="text-xl font-medium text-neutral-900 dark:text-neutral-100 mb-2">
        Something went wrong
      </h3>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm mb-4">
        {{ apiErrorMessage(error, 'Failed to load data') }}
      </p>
      <button
        type="button"
        class="bg-primary-blue text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-primary-blue/90 dark:bg-white dark:border dark:border-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 transition duration-150 ease-in-out"
        @click="reloadNuxtApp()"
      >
        Try Again
      </button>
    </div>
  </div>

  <div
    v-else
    class="flex flex-col gap-4 max-w-5xl mx-auto p-4 md:p-6"
  >
    <div>
      <h1 class="text-2xl font-medium text-neutral-900 dark:text-neutral-100 mb-1">
        Explore Boards
      </h1>
      <p class="text-neutral-500 dark:text-neutral-400 text-sm">
        {{ countLabel }}
      </p>
    </div>

    <!-- Logged out there is only "All": no tabs to choose from -->
    <nav
      v-if="tabs.length > 1"
      class="flex gap-6 border-b border-neutral-200 dark:border-neutral-700"
      aria-label="Filter boards"
    >
      <NuxtLink
        v-for="t in tabs"
        :key="t.id"
        :to="tabLink(t.id)"
        class="-mb-px pb-2 text-sm font-medium border-b-2 transition-colors"
        :class="!search && sort === t.id
          ? 'border-primary-blue text-neutral-900 dark:border-neutral-100 dark:text-neutral-100'
          : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'"
        :aria-current="!search && sort === t.id ? 'page' : 'false'"
      >
        {{ t.label }}
      </NuxtLink>
    </nav>

    <h2
      v-if="search || tabs.length === 1"
      class="font-semibold text-neutral-900 dark:text-neutral-100"
    >
      {{ search ? `Results for "${search}"` : current.label }}
    </h2>

    <div
      v-if="rows.length"
      class="bg-white dark:bg-neutral-900 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-700 p-4"
    >
      <div class="space-y-3">
        <div
          v-for="row in rows"
          :key="row.id"
          class="flex items-start justify-between gap-3 p-2 hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-lg transition-colors"
        >
          <NuxtLink
            :to="`/boards/${row.name}`"
            class="flex items-center gap-3 flex-1 min-w-0"
          >
            <div class="w-12 h-12 rounded-full overflow-hidden border-4 border-white bg-white dark:border-neutral-900 dark:bg-neutral-900">
              <CommunityAvatar
                :hash="row.avatar?.file_hash"
                :name="row.name"
                alt="Board avatar"
                gradient-class="bg-gradient-to-br from-purple-500 to-pink-500"
                size-class="font-bold text-lg"
              />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-medium text-neutral-900 dark:text-neutral-100 mb-0.5">
                b/{{ row.name }}
              </h3>
              <p class="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-1">
                {{ row.description || 'No description' }}
              </p>
              <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {{ row.subscribers_count }} members • {{ row.posts_count }} posts · {{ row.tests_count }} tests
              </p>
            </div>
          </NuxtLink>

          <div
            v-if="auth.user?.id !== row.author?.id"
            class="flex items-center gap-2 rounded-full border overflow-hidden"
            :class="[
              isJoined(row) ? 'border-red-500 dark:border-neutral-100' : 'border-primary-blue dark:border-neutral-100',
              pendingId === row.id ? 'animate-pulse' : ''
            ]"
          >
            <button
              v-if="isJoined(row)"
              type="button"
              class="px-3 py-2 bg-white dark:bg-neutral-900 text-red-500 dark:text-neutral-100 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-red-500/10 dark:hover:bg-neutral-100 dark:hover:text-neutral-900"
              :disabled="pendingId === row.id"
              @click.prevent.stop="toggle(row)"
            >
              <span>Joined</span>
            </button>
            <button
              v-else
              type="button"
              class="px-5 py-2 bg-white dark:bg-neutral-100 text-primary-blue dark:text-neutral-900 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-primary-blue/10 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
              :disabled="pendingId === row.id"
              @click.prevent.stop="toggle(row)"
            >
              <span>Join</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <FeedPagination
      v-if="rows.length"
      :page="page"
      :has-more="hasMore"
    />
    <FeedPastEnd
      v-else-if="page > 1"
      :page="page"
    />
    <div
      v-else
      class="bg-white dark:bg-neutral-900 rounded border border-neutral-300 dark:border-neutral-700 p-8 text-center"
    >
      <h2 class="text-neutral-800 dark:text-neutral-100 text-lg font-bold">
        {{ search ? 'Nothing found' : current.emptyTitle }}
      </h2>
      <p class="text-neutral-600 dark:text-neutral-300 text-sm">
        {{ search ? 'Try a different name.' : current.emptyMessage }}
      </p>
    </div>
  </div>
</template>
