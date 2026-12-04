import type { MaybeRefOrGetter, Ref } from 'vue'

interface FeedPage<T> {
  data: T[]
  liked?: number[]
}

interface FeedState<T> {
  items: T[]
  liked: number[]
  page: number
  hasMore: boolean
}

/**
 * Infinite-scroll feed (home feed, board posts, desc tests).
 *
 * - Page 1 is loaded with useAsyncData, so it is server-rendered.
 * - Later pages are fetched directly; a response that arrives after the feed
 *   was reset (sort / type / login change) is dropped.
 * - The loaded pages are kept per `key` for the session. Coming back with the
 *   browser's back/forward buttons shows them again (no refetch), so the
 *   router can restore the scroll position, as the React app did.
 * - The sentinel keeps loading while it stays in view, so a page that doesn't
 *   fill the screen doesn't stall.
 */
export async function useInfiniteFeed<T extends { id: number }>(options: {
  /** Identity of the list, e.g. `board:HotTake:latest`. Changing it resets the feed. */
  key: MaybeRefOrGetter<string>
  fetchPage: (page: number) => Promise<FeedPage<T>>
  limit?: number
  /** First page to show (`?page=N`); scrolling continues from there. */
  startPage?: number
}) {
  const limit = options.limit ?? 10
  const startPage = Math.max(1, Math.floor(options.startPage ?? 1))
  const key = computed(() => toValue(options.key))

  // Only written on the client: the server never shares state between requests.
  const store = useState<Record<string, FeedState<T>>>('infinite-feeds', () => ({}))
  const isHistoryNav = useState('history-nav', () => false)

  const initialKey = key.value
  const restoring = import.meta.client && isHistoryNav.value && !!store.value[initialKey]?.items.length

  const { data, error: initialError, status: initialStatus } = await useAsyncData(
    `feed:${initialKey}`,
    () => options.fetchPage(startPage),
    { immediate: !restoring }
  )

  function fromPage(res: FeedPage<T>, page = startPage): FeedState<T> {
    return { items: res.data, liked: res.liked ?? [], page, hasMore: res.data.length >= limit }
  }

  // Before the client has filled the store (SSR, hydration) the first page
  // comes straight from useAsyncData.
  const state = computed<FeedState<T> | null>(() => {
    const saved = store.value[key.value]
    if (saved) return saved
    if (key.value === initialKey && data.value) return fromPage(data.value)
    return null
  })

  if (import.meta.client && !restoring) {
    watch(data, (res) => {
      if (res) store.value[initialKey] = fromPage(res)
    }, { immediate: true })
  }

  const loading = ref(false)
  const error = ref<unknown>(null)
  let generation = 0

  async function loadPage(k: string, page: number) {
    const gen = ++generation
    loading.value = true
    error.value = null
    try {
      const res = await options.fetchPage(page)
      if (gen !== generation || k !== key.value) return
      const prev = page === startPage ? null : store.value[k]
      store.value[k] = {
        items: prev ? [...prev.items, ...res.data.filter(i => !prev.items.some(p => p.id === i.id))] : res.data,
        liked: prev ? [...prev.liked, ...(res.liked ?? [])] : (res.liked ?? []),
        page,
        hasMore: res.data.length >= limit
      }
    } catch (err) {
      if (gen === generation) error.value = err
    } finally {
      if (gen === generation) loading.value = false
    }
  }

  function loadMore() {
    const s = state.value
    if (loading.value || !s || !s.hasMore || initialStatus.value === 'pending') return
    // make sure the store owns the list before appending to it
    store.value[key.value] ??= s
    loadPage(key.value, s.page + 1)
  }

  /** Drop the loaded pages for the current key and load page 1 again. */
  function reload() {
    const k = key.value
    // keep showing the old list until the first page arrives
    return loadPage(k, startPage)
  }

  // Sort / type / login changed: start over (or show what that key already had).
  watch(key, (k) => {
    generation++
    loading.value = false
    if (!store.value[k]) loadPage(k, startPage)
  })

  function remove(id: number) {
    const s = store.value[key.value] ?? state.value
    if (!s) return
    store.value[key.value] = { ...s, items: s.items.filter(i => i.id !== id) }
  }

  // --- sentinel -----------------------------------------------------------
  const sentinel = ref<HTMLElement | null>(null)
  const sentinelVisible = ref(false)
  useIntersectionObserver(sentinel, ([entry]) => {
    sentinelVisible.value = !!entry?.isIntersecting
  }, { rootMargin: '400px' })
  watch(sentinelVisible, (visible) => {
    if (visible) loadMore()
  })
  // A page finished loading but the sentinel is still near the viewport (the
  // page didn't fill the screen): the observer won't fire again, so measure.
  // Measured after the new items are laid out, not from the observer's last value.
  watch(loading, async (isLoading) => {
    if (isLoading || !import.meta.client) return
    await nextTick()
    requestAnimationFrame(() => {
      const el = sentinel.value
      if (el && el.getBoundingClientRect().top < window.innerHeight + 400) loadMore()
    })
  })

  const items = computed(() => state.value?.items ?? [])
  const likedIds = computed(() => new Set(state.value?.liked ?? []))
  const hasMore = computed(() => state.value?.hasMore ?? true)
  const isFirstLoading = computed(() => !state.value && (initialStatus.value === 'pending' || loading.value))
  const isLoadingMore = computed(() => loading.value && !!state.value && state.value.items.length > 0)
  const feedError = computed(() => (state.value ? null : (error.value ?? initialError.value)))

  // For the crawlable `?page=N` links next to the sentinel.
  const nextPage = computed(() => (state.value?.page ?? startPage) + 1)
  const prevPage = startPage > 1 ? startPage - 1 : null

  return { items, likedIds, hasMore, isFirstLoading, isLoadingMore, error: feedError, sentinel, reload, remove, loadMore, nextPage, prevPage }
}

/**
 * A sort (or tab) choice that comes back when the page is reached with the
 * browser's back/forward buttons, so the restored feed matches it. A normal
 * visit starts from `initial`, like the React app.
 */
export function useRestorableChoice<T extends string>(id: string, initial: T) {
  const saved = useState<T>(`choice:${id}`, () => initial)
  const isHistoryNav = useState('history-nav', () => false)
  const choice = ref((import.meta.client && isHistoryNav.value ? saved.value : initial) as T) as Ref<T>
  saved.value = choice.value
  watch(choice, (v) => {
    saved.value = v
  })
  return choice
}
