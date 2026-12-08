<script setup lang="ts">
// 1:1 port of BoardPage.jsx: community header, then the board's posts (with the
// "What is on your mind" box) or its tests (with Create Test) as two tabs kept
// in ?tab=, the sort menu, and the item cards, one page at a time.
const props = defineProps<{
  name: string
}>()

const api = useApi()
const route = useRoute()
const auth = useAuthStore()

const base = computed(() => `/boards/${props.name}`)

const TABS = [
  { id: 'posts', label: 'Posts' },
  { id: 'tests', label: 'Tests' }
] as const
const tab = useQueryChoice<'posts' | 'tests'>('tab', TABS.map(t => t.id), 'posts')
const isPosts = computed(() => tab.value === 'posts')
// Links, not buttons, so crawlers can reach the tests of a board.
function tabLink(id: 'posts' | 'tests') {
  return { query: { ...route.query, tab: id === 'posts' ? undefined : id, page: undefined } }
}

// --- feed ---------------------------------------------------------------
const SORT_OPTIONS = [
  { id: 'latest', label: 'Latest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'popular', label: 'Popular' },
  { id: 'hot', label: 'Hot' }
] as const
const sort = useQueryChoice<string>('sort', SORT_OPTIONS.map(o => o.id), 'latest')

// The board (header) and its posts/tests are independent: load them at the same time.
const [
  { data: communityData, error: communityError, refresh: refreshCommunity },
  { page, limit, items, likedIds, hasMore, pending: feedPending, error: feedError, refresh: refreshFeed, remove }
] = await Promise.all([useAsyncData(
  `community-${props.name}`,
  () => api<{ data: Board, subscribed?: number[] }>(base.value)
), usePagedFeed<Post | Test>({
  key: () => `board:${props.name}:${tab.value}:${sort.value}`,
  fetchPage: (page, limit) => api<{ data: (Post | Test)[], liked?: number[] }>(`${base.value}/${tab.value}`, {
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

// The header knows how many posts/tests there are.
const totalPages = computed(() => {
  const count = Number(isPosts.value ? community.value?.posts_count : community.value?.tests_count)
  return count > 0 ? Math.ceil(count / limit) : null
})

function onDeleted(id: number) {
  remove(id)
}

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

        <nav
          class="flex gap-6 mb-6 border-b border-neutral-200 dark:border-neutral-700"
          aria-label="Board content"
        >
          <NuxtLink
            v-for="t in TABS"
            :key="t.id"
            :to="tabLink(t.id)"
            class="-mb-px pb-2 text-sm font-medium border-b-2 transition-colors"
            :class="tab === t.id
              ? 'border-primary-blue text-neutral-900 dark:border-neutral-100 dark:text-neutral-100'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'"
            :aria-current="tab === t.id ? 'page' : undefined"
          >
            {{ t.label }}
          </NuxtLink>
        </nav>

        <!-- Posts: create post box -->
        <template v-if="isPosts">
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

          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Posts
            </h2>
            <SortByMenu
              v-model="sort"
              :options="SORT_OPTIONS"
            />
          </div>
        </template>

        <!-- Tests: heading, sort and Create Test -->
        <div
          v-else
          class="flex items-center justify-between mb-6"
        >
          <h2 class="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Tests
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
              {{ isPosts ? 'Nothing yet!' : 'No tests yet' }}
            </h3>
            <p class="text-neutral-600 dark:text-neutral-300 text-sm text-center max-w-sm">
              {{ isPosts ? 'Be the first to share something!' : 'Be the first to create a test on this board!' }}
            </p>
          </div>
        </div>
      </div>

      <div v-if="items.length">
        <div
          v-for="(item, index) in items"
          :key="`${tab}-${sort}-${item.id}`"
          class="px-4 md:px-6"
        >
          <FeedItemCard
            :item="item"
            :item-type="isPosts ? 'post' : 'test'"
            :is-liked="likedIds.has(item.id)"
            :is-first="index === 0"
            @deleted="onDeleted"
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
