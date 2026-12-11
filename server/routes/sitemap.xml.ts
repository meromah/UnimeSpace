// /sitemap.xml: the public pages, every board, post and published test.
// Built from the public list endpoints and cached for an hour. An API error
// fails the request (and is not cached) rather than serving a partial list.

const STATIC_PATHS = ['/', '/boards', '/announcements', '/faq', '/contact', '/terms']
const PAGE_SIZE = 100 // the API maximum
const MAX_URLS = 50_000 // the sitemap protocol's limit for one file

interface Row {
  id: number
  name?: string
  board?: { name: string } | null
}

const XML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&apos;' }

async function fetchAll(apiBase: string, path: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let page = 1; rows.length < MAX_URLS; page++) {
    const res = await $fetch<{ data: Row[] }>(path, { baseURL: apiBase, query: { page, limit: PAGE_SIZE } })
    rows.push(...res.data)
    if (res.data.length < PAGE_SIZE) break
  }
  return rows
}

export default defineCachedEventHandler(async (event) => {
  const { apiBase, siteUrl } = useRuntimeConfig(event).public
  const [boards, posts, tests] = await Promise.all(
    ['/boards', '/posts', '/tests'].map(path => fetchAll(String(apiBase), path))
  )

  const board = (name: string) => `/boards/${encodeURIComponent(name)}`
  const paths = [
    ...STATIC_PATHS,
    ...boards!.map(b => board(b.name!)),
    ...posts!.filter(p => p.board).map(p => `${board(p.board!.name)}/posts/${p.id}`),
    ...tests!.filter(t => t.board).map(t => `${board(t.board!.name)}/tests/${t.id}`)
  ].slice(0, MAX_URLS)

  // The configured address, never the request's Host header: the result is cached.
  const origin = String(siteUrl).replace(/\/$/, '')
  const urls = paths
    .map(path => `  <url><loc>${(origin + path).replace(/[&<>"']/g, c => XML_ENTITIES[c]!)}</loc></url>`)
    .join('\n')

  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}, { maxAge: 3600, swr: false, getKey: () => 'sitemap' })
