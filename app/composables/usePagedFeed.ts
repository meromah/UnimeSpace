/** A post or a test in a mixed feed. Their ids can collide: use both fields. */
export type FeedItem = (Post | Test) & { type: 'post' | 'test' }

export interface FeedResponse {
  data: FeedItem[]
  liked?: { posts?: number[], tests?: number[] }
  has_more?: boolean
}

/**
 * Paged feed of posts and tests (home, board pages): one page at a time, the
 * page number in the URL (`?page=N`), rendered on the server. Back/forward and
 * shared links show the same page, and crawlers can follow the page links.
 */
export async function usePagedFeed(options: {
  /** Identity of the list apart from the page, e.g. `board:HotTake:latest`. */
  key: () => string
  fetchPage: (page: number, limit: number) => Promise<FeedResponse>
  limit?: number
}) {
  const limit = options.limit ?? 20
  const route = useRoute()
  const page = computed(() => Math.max(1, Math.floor(Number(route.query.page)) || 1))

  const { data, status, error, refresh } = await useAsyncData(
    () => `feed:${options.key()}:${page.value}:${limit}`,
    () => options.fetchPage(page.value, limit)
  )

  const items = computed(() => data.value?.data ?? [])
  const likedPosts = computed(() => new Set(data.value?.liked?.posts ?? []))
  const likedTests = computed(() => new Set(data.value?.liked?.tests ?? []))
  const isLiked = (item: FeedItem) => (item.type === 'post' ? likedPosts : likedTests).value.has(item.id)
  const hasMore = computed(() => !!data.value?.has_more)
  const pending = computed(() => status.value === 'pending')

  function remove(item: FeedItem) {
    if (data.value) data.value = { ...data.value, data: data.value.data.filter(i => i.type !== item.type || i.id !== item.id) }
  }

  if (import.meta.client) {
    watch(page, () => window.scrollTo({ top: 0 }))
  }

  return { page, limit, items, isLiked, hasMore, pending, error, refresh, remove }
}

/**
 * A choice kept in the URL query (e.g. `?sort=oldest`). Changing it goes back
 * to page 1. The default value is left out of the URL.
 */
export function useQueryChoice<T extends string>(name: string, allowed: readonly T[], initial: T) {
  const route = useRoute()
  const router = useRouter()
  return computed<T>({
    get: () => {
      const v = route.query[name]
      return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? v as T : initial
    },
    set: (v) => {
      router.push({ query: { ...route.query, [name]: v === initial ? undefined : v, page: undefined } })
    }
  })
}
