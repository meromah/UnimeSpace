<script setup lang="ts">
// 1:1 port of AsidePanel.jsx (+ Announcements.jsx, skeletons) from the original React app.
const api = useApi()
const auth = useAuthStore()
const { show: showToast } = useAppToast()

interface RecommendedCommunity {
  id: number
  name: string
  description: string | null
  subscribers_count: number
  author?: AuthorRef | null
  tests_count?: number
  posts_count?: number
}

// Independent requests: run them at the same time (the server render waits for the slower one).
const [
  { data: announcements, status: announcementsStatus },
  { data: communities, status: communitiesStatus }
] = await Promise.all([
  useAsyncData('aside-announcements', () =>
    api<{ data: Announcement[] }>('/announcements')
  ),
  useAsyncData('aside-recommended', () =>
    api<{ data: (RecommendedCommunity | null)[], subscribed?: { boards?: number[], descs?: number[] } }>('/recommended/communities')
  )
])

const subscribed = reactive({ boards: new Set<number>(), descs: new Set<number>() })
watch(communities, (value) => {
  subscribed.boards = new Set(value?.subscribed?.boards ?? [])
  subscribed.descs = new Set(value?.subscribed?.descs ?? [])
}, { immediate: true })

const pending = ref<string | null>(null)

const list = computed(() => (communities.value?.data ?? []).filter((c): c is RecommendedCommunity => c != null))

function isBoard(c: RecommendedCommunity) {
  return Object.hasOwn(c, 'posts_count')
}
function pathOf(c: RecommendedCommunity) {
  return isBoard(c) ? `b/${c.name}` : `d/${c.name}`
}
function hrefOf(c: RecommendedCommunity) {
  return isBoard(c) ? `/boards/${c.name}` : `/descs/${c.name}`
}
function isSubscribed(c: RecommendedCommunity) {
  return (isBoard(c) ? subscribed.boards : subscribed.descs).has(c.id)
}
function isOwn(c: RecommendedCommunity) {
  return auth.user?.id != null && auth.user.id === c.author?.id
}

async function toggleSubscription(c: RecommendedCommunity) {
  if (!auth.isLoggedIn) return navigateTo('/login')
  if (isOwn(c)) return
  const set = isBoard(c) ? subscribed.boards : subscribed.descs
  const joined = set.has(c.id)
  pending.value = pathOf(c)
  try {
    await api(`${hrefOf(c)}/subscribe`, { method: joined ? 'DELETE' : 'POST' })
    if (joined) set.delete(c.id)
    else set.add(c.id)
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  } finally {
    pending.value = null
  }
}

const footerLinks = [
  { label: 'Terms of Service', to: '/terms' },
  { label: 'Privacy Policy', to: '/terms#privacy-policy' },
  { label: 'Cookie Policy', to: '/terms#cookie-policy' },
  { label: 'Trademark Disclaimer', to: '/terms#trademark-disclaimer' },
  { label: 'Limitations of Liability', to: '/terms#limitations-of-liability' }
]
</script>

<template>
  <aside class="xl:h-screen xl:sticky xl:top-0 overflow-y-auto scrollbar-hide px-4 space-y-4 bg-white dark:bg-neutral-900">
    <NavSearchPanel />

    <!-- Announcements -->
    <div
      v-if="announcementsStatus === 'pending'"
      class="bg-white dark:bg-neutral-900 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-700 p-4"
    >
      <div class="h-4 w-32 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-3" />
      <div class="space-y-4">
        <div
          v-for="i in 3"
          :key="i"
          class="pb-4 border-b border-neutral-100 dark:border-neutral-700 last:border-b-0 last:pb-0"
        >
          <div class="h-5 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-2 w-3/4" />
          <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-2 w-24" />
          <div class="space-y-2">
            <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse w-full" />
            <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse w-5/6" />
          </div>
        </div>
      </div>
    </div>
    <div
      v-else
      class="bg-white dark:bg-neutral-900 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-700 p-4"
    >
      <h2 class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
        Announcements
      </h2>
      <div class="space-y-4">
        <div
          v-for="a in announcements?.data ?? []"
          :key="a.id"
          class="pb-4 border-b border-neutral-100 dark:border-neutral-700 last:border-b-0 last:pb-0"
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

    <!-- Recommended communities -->
    <div
      v-if="communitiesStatus === 'pending'"
      class="bg-white dark:bg-neutral-900 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-700 p-4"
    >
      <div class="h-4 w-40 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-3" />
      <div class="space-y-3">
        <div
          v-for="i in 5"
          :key="i"
          class="flex items-start justify-between gap-3 p-2 rounded-lg"
        >
          <div class="flex-1 min-w-0 w-full">
            <div class="h-4 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-2 w-24" />
            <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse mb-2 w-full" />
            <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse w-20 mt-1" />
          </div>
          <div class="h-8 w-16 bg-neutral-200 dark:bg-neutral-700 rounded-full animate-pulse flex-shrink-0" />
        </div>
      </div>
    </div>
    <div
      v-else
      class="bg-white dark:bg-neutral-900 rounded-lg shadow-sm border border-neutral-200 dark:border-neutral-700 p-4"
    >
      <h2 class="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
        Recommended Communities
      </h2>
      <div class="space-y-3">
        <div
          v-for="c in list"
          :key="c.name"
          class="flex flex-col justify-between gap-3 p-2 rounded-lg items-start hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-900 transition-colors"
        >
          <div class="min-w-0">
            <NuxtLink
              :to="hrefOf(c)"
              class="block text-sm font-medium text-neutral-900 dark:text-neutral-100 mb-0.5 line-clamp-1 w-full cursor-pointer"
            >
              {{ pathOf(c) }}
            </NuxtLink>
            <p class="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-1">
              {{ c.description }}
            </p>
            <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              {{ c.subscribers_count > 1 ? `${c.subscribers_count} members` : `${c.subscribers_count} member` }}
            </p>
          </div>
          <template v-if="!isOwn(c)">
            <button
              v-if="isSubscribed(c)"
              type="button"
              class="w-full bg-white dark:bg-neutral-900 text-red-500 dark:text-neutral-100 px-2 py-1.5 rounded-full text-xs font-bold hover:bg-red-500/10 dark:hover:bg-neutral-100 dark:hover:text-neutral-900 border border-red-500 dark:border-neutral-100 transition-colors cursor-pointer flex-shrink-0 disabled:opacity-100 disabled:animate-pulse"
              :disabled="pending === pathOf(c)"
              @click="toggleSubscription(c)"
            >
              <span>Joined</span>
            </button>
            <button
              v-else
              type="button"
              class="w-full bg-white dark:bg-neutral-100 text-primary-blue dark:text-neutral-900 px-4 py-1.5 rounded-full text-xs font-bold hover:bg-primary-blue/10 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 border border-primary-blue dark:border-neutral-100 transition-colors cursor-pointer flex-shrink-0 disabled:opacity-100 disabled:animate-pulse"
              :disabled="pending === pathOf(c)"
              @click="toggleSubscription(c)"
            >
              <span>Join</span>
            </button>
          </template>
        </div>
      </div>
    </div>

    <ul class="flex flex-wrap text-xs text-neutral-600 dark:text-neutral-400 gap-2 mb-10">
      <li
        v-for="link in footerLinks"
        :key="link.to"
        class="flex-1 min-w-fit"
      >
        <NuxtLink
          :to="link.to"
          class="hover:underline hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          {{ link.label }}
        </NuxtLink>
      </li>
      <li class="flex-1 min-w-fit">
        &copy; {{ new Date().getFullYear() }} UnimeSpace
      </li>
    </ul>
  </aside>
</template>
