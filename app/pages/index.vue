<script setup lang="ts">
useSeoMeta({
  title: 'Home',
  description: 'Boards for sharing posts, and a coding-test platform to sharpen your skills.'
})

const auth = useAuthStore()
const api = useApi()
const route = useRoute()
const router = useRouter()

const TYPE_KEY = 'unime:home:type'
// Always start from 'posts' on both server and client so SSR output and the
// initial client render match exactly; the saved preference (if any) is
// applied client-side after mount, past the point hydration cares about.
const type = ref<'posts' | 'tests'>('posts')
// Same options as the React app's SORT_BY (sent as `latest=1`, `oldest=1`, …).
const SORT_OPTIONS = [
  { id: 'latest', label: 'Latest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'popular', label: 'Popular' },
  { id: 'hot', label: 'Hot' }
] as const
type SortId = typeof SORT_OPTIONS[number]['id']
const sort = useQueryChoice<SortId>('sort', SORT_OPTIONS.map(o => o.id), 'latest')
const sortLabel = computed(() => SORT_OPTIONS.find(o => o.id === sort.value)?.label ?? 'Latest')
const showSortDropdown = ref(false)

function selectSort(id: SortId) {
  sort.value = id
  showSortDropdown.value = false
}
onMounted(() => {
  const saved = localStorage.getItem(TYPE_KEY)
  if (saved === 'posts' || saved === 'tests') type.value = saved
})

watch(type, (value) => {
  if (import.meta.client) localStorage.setItem(TYPE_KEY, value)
})

function selectType(id: 'posts' | 'tests') {
  if (id === type.value) return
  type.value = id
  // A page number of the other tab means nothing here. Only on a click: the
  // restore of the saved tab above must keep the page of a shared link.
  if (route.query.page) router.replace({ query: { ...route.query, page: undefined } })
}

// One-shot: makes the next request rebuild the user's cached post feed.
let rebuildFeed = false

const { page, items, likedIds, hasMore, pending, error, refresh, remove } = await usePagedFeed<Post | Test>({
  key: () => `home:${type.value}:${sort.value}:${auth.isLoggedIn}`,
  fetchPage: (page, limit) => {
    const rebuild = rebuildFeed
    rebuildFeed = false
    return api<{ data: (Post | Test)[], liked: number[] }>(auth.isLoggedIn ? `/feeds/${type.value}` : `/${type.value}`, {
      // `refresh` must be 1: the API rejects "true"
      query: { [sort.value]: 1, page, limit, refresh: rebuild ? 1 : undefined }
    })
  }
})

async function refreshFeed() {
  rebuildFeed = true
  // Leaving a later page fetches page 1 by itself.
  if (page.value > 1) await router.push({ query: { ...route.query, page: undefined } })
  else await refresh()
}
const isFirstLoading = computed(() => pending.value && !items.value.length)

const { data: announcements, status: announcementsStatus } = useAsyncData('aside-announcements', () =>
  api<{ data: Announcement[] }>('/announcements')
)

// CreateCTASection: React sent these to /profile and /create/post.
const profileHref = computed(() => (auth.isLoggedIn ? `/users/${auth.user?.username}` : '/login'))
const createPostHref = computed(() => (auth.isLoggedIn ? '/boards' : '/login'))

function onDeleted(id: number) {
  remove(id)
}

const feedTabs = [
  { id: 'posts', label: 'Posts' },
  { id: 'tests', label: 'Tests' }
] as const
</script>

<!-- 1:1 port of Feeds.jsx (+ HomeSortBy, CreateCTASection, FeedsSkeleton) from the React app -->
<template>
  <div>
    <!-- FeedsSkeleton -->
    <div
      v-if="isFirstLoading"
      class="relative grid gap-4 md:gap-6"
    >
      <div class="sticky top-0 left-0 right-0 grid grid-cols-2 bg-transparent py-0.5 backdrop-blur-sm border-b border-b-neutral-200 dark:border-b-neutral-700 z-50 animate-pulse">
        <div
          v-for="i in 2"
          :key="i"
          class="flex items-center justify-center py-5"
        >
          <div class="h-5 w-24 bg-neutral-200 dark:bg-neutral-700 rounded" />
        </div>
      </div>
      <div class="flex items-center justify-between animate-pulse px-4 md:px-6">
        <div class="h-5 w-32 bg-neutral-200 dark:bg-neutral-700 rounded" />
        <div class="flex items-center gap-2 px-4 py-2 border border-neutral-200 dark:border-neutral-700 rounded-lg">
          <div class="h-4 w-20 bg-neutral-200 dark:bg-neutral-700 rounded" />
          <div class="h-4 w-4 bg-neutral-200 dark:bg-neutral-700 rounded" />
        </div>
      </div>
      <div
        v-for="i in 20"
        :key="i"
        class="px-4 md:px-6"
      >
        <div
          class="block bg-white dark:bg-neutral-900 border-x border-b border-neutral-200 dark:border-neutral-700 p-4"
          :class="i === 1 ? 'rounded-t-lg border-t' : i === 20 ? 'rounded-b-lg' : ''"
        >
          <div class="relative flex items-start justify-between mb-3">
            <div class="flex items-start gap-3 flex-1">
              <div class="w-10 h-10 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse shrink-0" />
              <div class="flex flex-col gap-2 flex-1">
                <div class="h-4 w-32 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
                <div class="h-3 w-24 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
              </div>
            </div>
          </div>
          <div class="mb-3 flex flex-col gap-2">
            <div class="h-5 w-3/4 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-1" />
            <div class="h-4 w-full bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
            <div class="h-4 w-5/6 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse" />
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      :class="items.length ? 'flex flex-col gap-4' : ''"
    >
      <!-- HomeSortBy -->
      <div class="flex items-center justify-between px-4 md:px-6 pt-3 pb-3.5 mb-4 md:mb-6 border-b border-neutral-200 dark:border-neutral-700">
        <div class="flex gap-8">
          <button
            v-for="tab in feedTabs"
            :key="tab.id"
            type="button"
            class="pb-3 text-sm font-medium transition-all duration-200 relative cursor-pointer"
            :class="type === tab.id
              ? 'text-neutral-900 dark:text-neutral-100'
              : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300'"
            @click="selectType(tab.id)"
          >
            {{ tab.label }}
            <div
              class="absolute bottom-0 left-0 right-0 h-0.5 bg-neutral-900 dark:bg-neutral-100 transition-all duration-200"
              :class="type === tab.id ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'"
            />
          </button>
        </div>
        <div class="flex items-center gap-2">
          <!-- Only the logged-in post feed is cached per user -->
          <button
            v-if="auth.isLoggedIn && type === 'posts'"
            type="button"
            class="p-2 text-neutral-500 dark:text-neutral-400 hover:text-primary-blue dark:hover:text-neutral-100 rounded-lg transition-colors cursor-pointer disabled:cursor-default"
            aria-label="Refresh feed"
            title="Refresh feed"
            :disabled="pending"
            @click="refreshFeed"
          >
            <UIcon
              name="i-lucide-refresh-cw"
              class="block w-4 h-4"
              :class="{ 'animate-spin': pending }"
            />
          </button>
          <div class="relative">
            <button
              type="button"
              class="flex items-center gap-2 px-4 py-2 text-sm text-neutral-700 dark:text-neutral-900 bg-white dark:bg-neutral-100 border border-neutral-200 dark:border-neutral-100 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 transition-colors duration-150 ease-in-out"
              @click="showSortDropdown = !showSortDropdown"
            >
              <span>{{ sortLabel }}</span>
              <UIcon
                name="i-lucide-chevron-down"
                class="w-4 h-4 transition-transform"
                :class="{ 'rotate-180': showSortDropdown }"
              />
            </button>
            <template v-if="showSortDropdown">
              <div
                class="fixed inset-0 z-10"
                @click="showSortDropdown = false"
              />
              <div class="absolute right-0 mt-2 w-40 bg-white dark:bg-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-lg z-20">
                <button
                  v-for="option in SORT_OPTIONS"
                  :key="option.id"
                  type="button"
                  class="w-full text-left px-4 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                  :class="sort === option.id
                    ? 'text-primary-blue dark:text-neutral-100 font-medium bg-primary-blue/5 dark:bg-neutral-700'
                    : 'text-neutral-700 dark:text-neutral-400'"
                  @click="selectSort(option.id)"
                >
                  {{ option.label }}
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- CreateCTASection -->
      <div class="mx-4 md:mx-6 flex items-center gap-3 p-4 shadow shadow-neutral-300 dark:shadow-none dark:border dark:border-neutral-800 dark:hover:border-neutral-700 hover:shadow-neutral-400 transition-all ease-in-out duration-150 rounded-lg">
        <NuxtLink
          :to="profileHref"
          class="rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs font-semibold shadow-md hover:shadow-lg transition-shadow cursor-pointer ring-2 ring-white dark:ring-neutral-900 flex-shrink-0"
        >
          <UserAvatar
            :hash="auth.user?.avatar?.file_hash"
            :alt="auth.user?.name || 'User'"
            class="w-8 h-8 rounded-full object-cover flex-shrink-0"
          />
        </NuxtLink>
        <NuxtLink
          :to="createPostHref"
          class="flex-1 px-4 py-2 text-sm text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800 rounded-lg transition-colors cursor-pointer border border-transparent"
        >
          What is on your mind{{ auth.user?.username ? `, ${auth.user.username}` : '' }}?
        </NuxtLink>
        <NuxtLink
          :to="createPostHref"
          class="p-2 text-neutral-500 dark:text-neutral-400 hover:text-primary-blue dark:hover:text-neutral-300 rounded-lg transition-colors cursor-pointer"
          aria-label="Attach file"
        >
          <UIcon
            name="i-lucide-paperclip"
            class="block w-5 h-5"
          />
        </NuxtLink>
      </div>

      <!-- Announcements strip (mobile only) -->
      <div class="sm:hidden mx-4 md:mx-6">
        <div v-if="announcementsStatus === 'pending'">
          <div class="h-4 w-32 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-3" />
        </div>
        <div v-else>
          <h2 class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
            Announcements
          </h2>
          <div class="flex gap-4 overflow-x-auto">
            <div
              v-for="a in announcements?.data ?? []"
              :key="a.id"
              class="bg-white dark:bg-neutral-900 w-full p-4 border border-neutral-100 dark:border-neutral-700 rounded-lg shadow min-w-3/4"
            >
              <h3 class="text-base font-medium text-neutral-900 dark:text-neutral-100 mb-1">
                {{ a.title }}
              </h3>
              <RelativeTime
                :date="a.created_at"
                class="text-xs text-neutral-400"
              />
              <p class="text-sm text-neutral-600 dark:text-neutral-300 mb-2">
                {{ a.body }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- A failed request must not look like an empty feed -->
      <AppErrorDisplay
        v-if="error"
        :error="error"
      />

      <!-- Cards -->
      <div v-else-if="items.length">
        <div
          v-for="item in items"
          :key="`${type}-${item.id}`"
          class="px-4 md:px-6"
        >
          <FeedItemCard
            :item="item"
            :item-type="type === 'posts' ? 'post' : 'test'"
            :is-liked="likedIds.has(item.id)"
            @deleted="onDeleted"
          />
        </div>

        <FeedPagination
          :page="page"
          :has-more="hasMore"
        />
      </div>

      <FeedPastEnd
        v-else-if="page > 1"
        :page="page"
      />

      <!-- Empty state -->
      <div
        v-else
        class="flex flex-col items-center justify-center py-16 px-4"
      >
        <div class="bg-neutral-100 dark:bg-neutral-800 rounded-full p-6 mb-4">
          <UIcon
            name="i-lucide-inbox"
            class="block size-6 text-neutral-400 dark:text-neutral-500"
          />
        </div>
        <h3 class="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
          No posts yet. Be a first one to post
        </h3>
        <p class="text-neutral-600 dark:text-neutral-300 text-sm text-center max-w-sm">
          Be the first to post something!
        </p>
      </div>
    </div>
  </div>
</template>
