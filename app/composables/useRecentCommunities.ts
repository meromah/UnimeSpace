// Port of the React app's recentCommunitiesSlice: the last 10 boards
// visited, newest first, kept in localStorage under the same key the React app
// used ("recentCommunities", items {id: 'b/name', name, to}).
// Links are rebuilt from the id, so entries the React app saved (with React
// paths like /b/name) still lead to the right page here.
const STORAGE_KEY = 'recentCommunities'
const MAX_ITEMS = 10

// Descs were merged into boards (UnimeSpace#9). Most kept their name; these
// were merged into a board with another one. nuxt.config.ts redirects the same.
const RENAMED_DESCS: Record<string, string> = {
  Database_Mod_A: 'Database_A',
  Database_Mod_B: 'Database_B',
  Operating_Systems_A: 'Operating_Systems'
}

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
  return null
}

// A saved desc ('d/name') becomes the board it was merged into.
function toBoardEntry(entry: StoredCommunity): StoredCommunity {
  if (!entry.id.startsWith('d/')) return entry
  const old = entry.id.slice(2)
  const id = `b/${RENAMED_DESCS[old] ?? old}`
  return { id, name: id, to: toVuePath(id) ?? undefined }
}

function load(): StoredCommunity[] {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(data)) return []
    const entries = data.filter(x => x && typeof x.id === 'string').map(toBoardEntry)
    // a desc and its board may both have been saved: keep the most recent
    return entries.filter((x, i) => entries.findIndex(y => y.id === x.id) === i)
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

  function add(name: string) {
    if (!import.meta.client || !name) return
    if (!loaded.value) {
      list.value = load()
      loaded.value = true
    }
    const id = `b/${name}`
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
