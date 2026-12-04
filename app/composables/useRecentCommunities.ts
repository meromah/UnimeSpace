// Port of the React app's recentCommunitiesSlice: the last 10 boards/descs
// visited, newest first, kept in localStorage under the same key the React app
// used ("recentCommunities", items {id: 'b/name' | 'd/name', name, to}).
// Links are rebuilt from the id, so entries the React app saved (with React
// paths like /b/name) still lead to the right page here.
const STORAGE_KEY = 'recentCommunities'
const MAX_ITEMS = 10

interface StoredCommunity {
  id: string
  name: string
  to?: string
}

export interface RecentCommunity {
  id: string
  name: string
  to: string
}

function toVuePath(id: string) {
  const [kind, ...rest] = id.split('/')
  const name = rest.join('/')
  if (!name) return null
  if (kind === 'b') return `/boards/${name}`
  if (kind === 'd') return `/descs/${name}`
  return null
}

function load(): StoredCommunity[] {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(data) ? data.filter(x => x && typeof x.id === 'string') : []
  } catch {
    return []
  }
}

export function useRecentCommunities() {
  // Empty during SSR and hydration; filled from localStorage once mounted.
  const list = useState<StoredCommunity[]>('recent-communities', () => [])
  const loaded = useState('recent-communities-loaded', () => false)

  onMounted(() => {
    if (!loaded.value) {
      list.value = load()
      loaded.value = true
    }
  })

  function add(kind: 'board' | 'desc', name: string) {
    if (!import.meta.client || !name) return
    if (!loaded.value) {
      list.value = load()
      loaded.value = true
    }
    const id = `${kind === 'board' ? 'b' : 'd'}/${name}`
    const item: StoredCommunity = { id, name: id, to: toVuePath(id) ?? undefined }
    list.value = [item, ...list.value.filter(x => x.id !== id)].slice(0, MAX_ITEMS)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.value))
    } catch {
      // storage full or blocked: keep the in-memory list
    }
  }

  const items = computed<RecentCommunity[]>(() =>
    list.value.flatMap((x) => {
      const to = toVuePath(x.id)
      return to ? [{ id: x.id, name: x.name || x.id, to }] : []
    })
  )

  return { items, add }
}
