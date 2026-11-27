<script setup lang="ts">
useSeoMeta({
  title: 'Home',
  description: 'A community for blogs and boards, and a coding-test platform to sharpen your skills.'
})

const auth = useAuthStore()
const api = useApi()
const config = useRuntimeConfig()

const TYPE_KEY = 'unime:home:type'
// Always start from 'posts' on both server and client so SSR output and the
// initial client render match exactly; the saved preference (if any) is
// applied client-side after mount, past the point hydration cares about.
const type = ref<'posts' | 'tests'>('posts')
const sort = ref<'latest' | 'popular'>('latest')
const page = ref(1)

onMounted(() => {
  const saved = localStorage.getItem(TYPE_KEY)
  if (saved === 'posts' || saved === 'tests') type.value = saved
})

watch(type, (value) => {
  page.value = 1
  if (import.meta.client) localStorage.setItem(TYPE_KEY, value)
})
watch(sort, () => { page.value = 1 })

const items = ref<(Post | Test)[]>([])
const likedIds = ref<Set<number>>(new Set())
const hasMore = ref(true)
const sentinel = useTemplateRef('sentinel')

const { data: feedData, status } = await useAsyncData(
  () => `home-feed-data-${type.value}-${sort.value}-${page.value}-${auth.isLoggedIn}`,
  async () => {
    const path = auth.isLoggedIn ? `/feeds/${type.value}` : `/${type.value}`
    return api<{ data: (Post | Test)[], liked: number[] }>(path, {
      query: { [sort.value]: true, page: page.value, limit: 10 }
    })
  },
  { watch: [type, sort, page, () => auth.isLoggedIn] }
)

watch(feedData, (res) => {
  if (!res) return
  if (page.value === 1) {
    items.value = res.data
  } else {
    items.value = [...items.value, ...res.data]
  }
  likedIds.value = new Set(res.liked ?? [])
  hasMore.value = res.data.length >= 10
}, { immediate: true })

const isLoadingMore = computed(() => status.value === 'pending' && page.value > 1)

function loadMore() {
  if (status.value === 'pending' || !hasMore.value) return
  page.value += 1
}

useIntersectionObserver(sentinel, ([entry]) => {
  if (entry?.isIntersecting) loadMore()
}, { rootMargin: '400px' })

function avatarUrl(author?: AuthorRef) {
  return author?.avatar?.file_hash ? fileUrl(author.avatar.file_hash, config.public.apiBase) : undefined
}

const composerHref = computed(() => (type.value === 'posts' ? '/boards' : '/descs'))
const composerHint = computed(() => (type.value === 'posts' ? 'a board to post in' : 'a test category'))
</script>

<template>
  <div>
    <div class="sticky top-0 md:top-0 z-10 bg-default/90 backdrop-blur border-b border-default">
      <div class="flex">
        <button
          class="flex-1 py-3.5 text-sm font-medium text-center border-b-2 transition-colors"
          :class="type === 'posts' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-default'"
          @click="type = 'posts'"
        >
          Posts
        </button>
        <button
          class="flex-1 py-3.5 text-sm font-medium text-center border-b-2 transition-colors"
          :class="type === 'tests' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-default'"
          @click="type = 'tests'"
        >
          Tests
        </button>
      </div>
    </div>

    <div class="p-4 space-y-4">
      <div class="flex items-center justify-between">
        <UTabs
          v-model="sort"
          :items="[{ label: 'Latest', value: 'latest' }, { label: 'Popular', value: 'popular' }]"
          size="xs"
          class="w-fit"
        />
      </div>

      <!-- Composer CTA -->
      <NuxtLink
        v-if="auth.isLoggedIn"
        :to="composerHref"
        class="flex items-center gap-3 p-3 rounded-xl border border-default hover:border-primary transition-colors"
      >
        <UAvatar
          :src="avatarUrl(auth.user as unknown as AuthorRef)"
          :alt="auth.user?.name"
          size="sm"
        />
        <span class="flex-1 text-sm text-muted px-3 py-2 bg-elevated rounded-lg">
          What's on your mind, {{ auth.user?.username }}? Pick {{ composerHint }} to get started.
        </span>
        <UIcon
          name="i-lucide-square-pen"
          class="text-muted shrink-0"
        />
      </NuxtLink>
      <UAlert
        v-else
        icon="i-lucide-lock"
        variant="subtle"
        color="neutral"
        title="Log in to post"
        description="Join the community to write posts and take coding tests."
      >
        <template #actions>
          <UButton
            to="/login"
            size="sm"
          >
            Log in
          </UButton>
        </template>
      </UAlert>

      <!-- Feed -->
      <div
        v-if="status === 'pending' && page === 1"
        class="space-y-4"
      >
        <USkeleton
          v-for="i in 4"
          :key="i"
          class="h-32 w-full rounded-xl"
        />
      </div>

      <div
        v-else-if="items.length"
        class="space-y-4"
      >
        <template v-if="type === 'posts'">
          <BlogPostCard
            v-for="post in (items as Post[])"
            :key="post.id"
            :post="{ ...post, youLiked: likedIds.has(post.id) }"
            :board-name="post.board?.name ?? ''"
            show-board
          />
        </template>
        <template v-else>
          <TestCard
            v-for="test in (items as Test[])"
            :key="test.id"
            :test="{ ...test, youLiked: likedIds.has(test.id) }"
            show-desc
          />
        </template>

        <div
          v-if="hasMore"
          ref="sentinel"
          class="flex justify-center py-4"
        >
          <UIcon
            v-if="isLoadingMore"
            name="i-lucide-loader-2"
            class="size-5 text-muted animate-spin"
          />
        </div>
      </div>

      <UAlert
        v-else
        icon="i-lucide-inbox"
        variant="subtle"
        color="neutral"
        :title="type === 'posts' ? 'No posts yet' : 'No tests published yet'"
        :description="type === 'posts' ? 'Be the first to write one.' : 'Check back soon, or browse test categories.'"
      />
    </div>
  </div>
</template>
