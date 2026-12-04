<script setup lang="ts">
// 1:1 port of BoardPage.jsx / DescPage.jsx: community header, the board's
// "What is on your mind" box (inline CreatePost) or the desc's Create Test
// button, the sort menu, and the item cards with infinite scroll.
const props = defineProps<{
  kind: 'board' | 'desc'
  name: string
}>()

const api = useApi()
const route = useRoute()
const startPage = Math.max(1, Number(route.query.page) || 1)
const auth = useAuthStore()

const isBoard = computed(() => props.kind === 'board')
const base = computed(() => `/${isBoard.value ? 'boards' : 'descs'}/${props.name}`)

const { data: communityData, error: communityError, refresh: refreshCommunity } = await useAsyncData(
  `community-${props.kind}-${props.name}`,
  () => api<{ data: Board | Desc, subscribed?: number[] }>(base.value)
)

const community = computed(() => communityData.value?.data ?? null)
const subscribed = computed(() => !!community.value && (communityData.value?.subscribed ?? []).includes(community.value.id))
const notFound = computed(() => (communityError.value as { statusCode?: number } | null)?.statusCode === 404)
if (import.meta.server && notFound.value) setResponseStatus(useRequestEvent()!, 404)

useSeoMeta({
  title: () => `${isBoard.value ? 'b/' : 'd/'}${props.name}`,
  description: () => community.value?.description || undefined
})

// Sidebar "Recent" (React: addRecentCommunity once the community has loaded).
const recent = useRecentCommunities()
onMounted(() => {
  watch(community, (v) => {
    if (v) recent.add(props.kind, props.name)
  }, { immediate: true })
})

// --- feed ---------------------------------------------------------------
const SORT_OPTIONS = [
  { id: 'latest', label: 'Latest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'popular', label: 'Popular' },
  { id: 'hot', label: 'Hot' }
] as const
const sort = useRestorableChoice<string>(`${props.kind}:${props.name}:sort`, 'latest')

const {
  items, likedIds, hasMore, isLoadingMore, error: feedError, sentinel, reload, remove, loadMore, nextPage, prevPage
} = await useInfiniteFeed<Post | Test>({
  startPage,
  key: () => `${props.kind}:${props.name}:${sort.value}:p${startPage}`,
  fetchPage: page => api<{ data: (Post | Test)[], liked?: number[] }>(`${base.value}/${isBoard.value ? 'posts' : 'tests'}`, {
    query: { [sort.value]: 1, page, limit: 10 }
  })
})
const feedPending = computed(() => !items.value.length && hasMore.value && !feedError.value)

function onDeleted(id: number) {
  remove(id)
}

async function reloadFeed() {
  await reload()
  refreshCommunity()
}

// --- create post (board) / create test (desc) ----------------------------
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
          :kind="kind"
          :community="community"
          :subscribed="subscribed"
          @changed="refreshCommunity()"
        />

        <!-- Board: create post box -->
        <template v-if="isBoard">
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

        <!-- Desc: heading, sort and Create Test -->
        <div
          v-else
          class="flex items-center justify-between mb-6"
        >
          <h2 class="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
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
          :class="isBoard ? '' : 'shadow-sm'"
        >
          <div
            v-if="!items.length && !feedPending"
            class="flex flex-col items-center justify-center py-16 px-4"
          >
            <div class="bg-neutral-100 dark:bg-neutral-800 rounded-full p-6 mb-4">
              <UIcon
                name="i-lucide-file-text"
                class="block size-6 text-neutral-700 dark:text-neutral-200"
              />
            </div>
            <h3 class="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
              {{ isBoard ? 'Nothing yet!' : 'No tests yet' }}
            </h3>
            <p class="text-neutral-600 dark:text-neutral-300 text-sm text-center max-w-sm">
              {{ isBoard ? 'Be the first to share something!' : 'Be the first to create a test in this desc!' }}
            </p>
          </div>
        </div>
      </div>

      <div v-if="items.length">
        <div
          v-for="(item, index) in items"
          :key="`${kind}-${sort}-${item.id}`"
          class="px-4 md:px-6"
        >
          <FeedItemCard
            :item="item"
            :item-type="isBoard ? 'post' : 'test'"
            :is-liked="likedIds.has(item.id)"
            :is-first="index === 0"
            @deleted="onDeleted"
          />
        </div>
      </div>

      <!-- Crawlable pagination: search engines don't scroll, so each page is
           also reachable at ?page=N (server-rendered). JS keeps infinite scroll. -->
      <a
        v-if="prevPage"
        :href="`${route.path}?page=${prevPage}`"
        rel="prev"
        class="sr-only"
      >Previous page</a>
      <a
        v-if="hasMore"
        :href="`${route.path}?page=${nextPage}`"
        rel="next"
        class="sr-only"
        @click.prevent="loadMore"
      >Next page</a>
      <div
        v-if="hasMore && items.length"
        ref="sentinel"
        class="flex justify-center py-6"
      >
        <UIcon
          v-if="isLoadingMore"
          name="i-lucide-loader-2"
          class="h-10 w-10 animate-spin text-[oklch(58.5%_0.233_277.117)] dark:text-[oklch(67.3%_0.182_276.935)]"
        />
      </div>
    </div>
  </div>
</template>
