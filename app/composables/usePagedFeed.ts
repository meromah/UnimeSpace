/**
 * Paged feed (home feed, board posts, desc tests): one page at a time, the
 * page number in the URL (`?page=N`), rendered on the server. Back/forward and
 * shared links show the same page, and crawlers can follow the page links.
 */
export async function usePagedFeed<T extends { id: number }>(options: {
  /** Identity of the list apart from the page, e.g. `board:HotTake:latest`. */
  key: () => string
  fetchPage: (page: number, limit: number) => Promise<{ data: T[], liked?: number[] }>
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
  const likedIds = computed(() => new Set(data.value?.liked ?? []))
  // The API sends no total: a full page means there may be another one.
  const hasMore = computed(() => (data.value?.data.length ?? 0) >= limit)
  const pending = computed(() => status.value === 'pending')

  function remove(id: number) {
    if (data.value) data.value = { ...data.value, data: data.value.data.filter(i => i.id !== id) }
  }

  if (import.meta.client) {
    watch(page, () => window.scrollTo({ top: 0 }))
  }

  return { page, limit, items, likedIds, hasMore, pending, error, refresh, remove }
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
