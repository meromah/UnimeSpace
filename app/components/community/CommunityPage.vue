<script setup lang="ts">
// Port of BoardPage.jsx: community header, the "What is on your mind" box, the
// sort menu and Create Test, then the board's posts and tests in one list, one
// page at a time.
const props = defineProps<{
  name: string
}>()

const api = useApi()
const route = useRoute()
const auth = useAuthStore()

const base = computed(() => `/boards/${props.name}`)

// --- feed ---------------------------------------------------------------
const SORT_OPTIONS = [
  { id: 'latest', label: 'Latest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'popular', label: 'Popular' },
  { id: 'hot', label: 'Hot' }
] as const
const sort = useQueryChoice<string>('sort', SORT_OPTIONS.map(o => o.id), 'latest')

// The board (header) and its feed are independent: load them at the same time.
const [
  { data: communityData, error: communityError, refresh: refreshCommunity },
  { page, limit, items, isLiked, hasMore, pending: feedPending, error: feedError, refresh: refreshFeed, remove }
] = await Promise.all([useAsyncData(
  `community-${props.name}`,
  () => api<{ data: Board, subscribed?: number[] }>(base.value)
), usePagedFeed({
  key: () => `board:${props.name}:${sort.value}`,
  fetchPage: (page, limit) => api<FeedResponse>(`${base.value}/feed`, {
    query: { [sort.value]: 1, page, limit }
  })
})])

const community = computed(() => communityData.value?.data ?? null)
const subscribed = computed(() => !!community.value && (communityData.value?.subscribed ?? []).includes(community.value.id))
const notFound = computed(() => (communityError.value as { statusCode?: number } | null)?.statusCode === 404)
if (import.meta.server && notFound.value) setResponseStatus(useRequestEvent()!, 404)

useSeoMeta({
  title: () => `b/${props.name}`,
  description: () => community.value?.description || undefined
})

// Sidebar "Recent" (React: addRecentCommunity once the community has loaded).
const recent = useRecentCommunities()
onMounted(() => {
  watch(community, (v) => {
    if (v) recent.add(props.name)
  }, { immediate: true })
})

// The header's counts give "of M"; they are only an estimate, so the feed's
// has_more decides whether there is a next page.
const totalPages = computed(() => {
  const count = Number(community.value?.posts_count) + Number(community.value?.tests_count)
  if (!(count > 0)) return null
  return hasMore.value ? Math.max(Math.ceil(count / limit), page.value + 1) : page.value
})

async function reloadFeed() {
  // a new post shows up on the first page
  if (page.value !== 1) await navigateTo({ query: { ...route.query, page: undefined } })
  else await refreshFeed()
  refreshCommunity()
}

// --- create post ------------------------------------------------------
const showCreatePost = ref(false)
const initials = computed(() => {
  const name = auth.isLoggedIn ? auth.user?.name : 'User'
  if (!name) return 'U'
  return name.split(' ').map(w => w[0] ?? '').join('').toUpperCase().slice(0, 2)
})

function onShowCreatePost() {
  if (!auth.isLoggedIn) return navigateTo('/login')
  showCreatePost.value = true
}

function onPostCreated() {
  showCreatePost.value = false
  reloadFeed()
}
</script>

<template>
  <AppNotFound v-if="notFound" />
  <AppErrorDisplay
    v-else-if="communityError || feedError"
    :error="communityError || feedError"
  />
  <div
    v-else-if="community"
    class="min-h-screen bg-primary-bg dark:bg-neutral-950"
  >
    <div class="flex flex-col gap-4">
      <div class="w-full mx-auto px-4 py-8">
        <CommunityHeader
          :community="community"
          :subscribed="subscribed"
          @changed="refreshCommunity()"
        />

        <!-- Create post box -->
        <div class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 mb-6">
          <div
            v-if="!showCreatePost"
            class="flex items-center gap-3 p-4"
          >
            <div
              class="rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-shadow cursor-pointer ring-2 ring-white dark:ring-neutral-900 flex-shrink-0"
              @click="onShowCreatePost"
            >
              <p class="w-11 h-11 flex items-center justify-center rounded-full">
                {{ initials }}
              </p>
            </div>
            <div
              class="flex-1 px-4 py-2 text-sm text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer border border-transparent hover:border-neutral-200 dark:hover:border-neutral-600"
              @click="onShowCreatePost"
            >
              What is on your mind, {{ auth.user?.username || 'User' }}?
            </div>
            <button
              type="button"
              class="p-2 text-neutral-500 dark:text-neutral-400 hover:text-primary-blue hover:bg-primary-blue/10 dark:hover:bg-primary-blue/20 rounded-lg transition-colors cursor-pointer"
              aria-label="Attach file"
              @click="onShowCreatePost"
            >
              <UIcon
                name="i-lucide-paperclip"
                class="block w-5 h-5"
              />
            </button>
          </div>
          <PostCreatePost
            v-else-if="auth.isLoggedIn"
            :board-name="name"
            @cancel="showCreatePost = false"
            @created="onPostCreated"
          />
        </div>

        <div class="flex items-center justify-between mb-6">
          <h2 class="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Posts and tests
          </h2>
          <div class="flex items-center gap-3">
            <SortByMenu
              v-model="sort"
              :options="SORT_OPTIONS"
            />
            <!-- React opened its test builder in a pop-up here (section 8). -->
            <NuxtLink
              v-if="auth.isLoggedIn"
              :to="`${base}/tests/create`"
              class="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white dark:text-neutral-900 bg-primary-blue dark:bg-neutral-100 hover:bg-primary-blue/90 dark:hover:bg-neutral-900 hover:text-white dark:hover:text-neutral-100 rounded-lg transition-colors shadow-sm"
              aria-label="Create test"
            >
              <UIcon
                name="i-lucide-plus"
                class="block w-5 h-5"
              />
              Create Test
            </NuxtLink>
          </div>
        </div>

        <!-- Feed frame; React showed the empty state inside it (and an empty frame otherwise). -->
        <div
          class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700"
        >
          <FeedPastEnd
            v-if="!items.length && !feedPending && page > 1"
            :page="page"
          />
          <div
            v-else-if="!items.length && !feedPending"
            class="flex flex-col items-center justify-center py-16 px-4"
          >
            <div class="bg-neutral-100 dark:bg-neutral-800 rounded-full p-6 mb-4">
              <UIcon
                name="i-lucide-file-text"
                class="block size-6 text-neutral-700 dark:text-neutral-200"
              />
            </div>
            <h3 class="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
              Nothing yet!
            </h3>
            <p class="text-neutral-600 dark:text-neutral-300 text-sm text-center max-w-sm">
              Be the first to share something!
            </p>
          </div>
        </div>
      </div>

      <div v-if="items.length">
        <div
          v-for="(item, index) in items"
          :key="`${item.type}-${sort}-${item.id}`"
          class="px-4 md:px-6"
        >
          <FeedItemCard
            :item="item"
            :item-type="item.type"
            :is-liked="isLiked(item)"
            :is-first="index === 0"
            @deleted="remove(item)"
          />
        </div>
      </div>

      <FeedPagination
        v-if="items.length || feedPending"
        :page="page"
        :has-more="hasMore"
        :total-pages="totalPages"
      />
    </div>
  </div>
</template>
