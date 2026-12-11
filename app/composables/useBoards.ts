export interface BoardFileRef {
  file_hash: string
}

export interface BoardAuthorRef {
  id: number
  username: string
  avatar: BoardFileRef | null
}

export interface Board {
  id: number
  name: string
  description: string | null
  author_id: number | null
  author: BoardAuthorRef | null
  banner: BoardFileRef | null
  avatar: BoardFileRef | null
  posts_count: number
  tests_count: number
  subscribers_count: number
  created_at: string
}

export interface BoardListParams {
  author?: string
  latest?: boolean
  oldest?: boolean
  popular?: boolean
  limit?: number
  page?: number
}

export function useBoards() {
  const api = useApi()

  function list(params: BoardListParams = {}) {
    return api<{ data: Board[], subscribed: number[] }>('/boards', { query: params })
  }

  function search(query: string, params: { limit?: number, page?: number } = {}) {
    return api<{ data: Board[], subscribed: number[] }>('/boards/search', { query: { search: query, ...params } })
  }

  function show(name: string) {
    return api<{ data: Board, subscribed: boolean }>(`/boards/${name}`)
  }

  function myBoards() {
    return api<{ data: Board[] }>('/boards/my')
  }

  function checkNameAvailability(value: string) {
    return api<{ isAvailable: boolean }>('/boards/isBoardNameAvailable', { query: { value } })
  }

  function create(payload: { name: string, description?: string }) {
    return api<{ data: Board }>('/boards', { method: 'POST', body: payload })
  }

  function update(name: string, payload: { name?: string, description?: string }) {
    return api<{ data: Board }>(`/boards/${name}`, { method: 'PUT', body: payload })
  }

  function destroy(name: string) {
    return api(`/boards/${name}`, { method: 'DELETE' })
  }

  function uploadBanner(name: string, file: File) {
    const form = new FormData()
    form.append('files[]', file)
    return api<{ hash: string }>(`/boards/${name}/banner`, { method: 'POST', body: form })
  }

  function deleteBanner(name: string) {
    return api(`/boards/${name}/banner`, { method: 'DELETE' })
  }

  function uploadAvatar(name: string, file: File) {
    const form = new FormData()
    form.append('files[]', file)
    return api<{ hash: string }>(`/boards/${name}/avatar`, { method: 'POST', body: form })
  }

  function deleteAvatar(name: string) {
    return api(`/boards/${name}/avatar`, { method: 'DELETE' })
  }

  /** Join (true) or leave a board, then reload the sidebar's Joined Boards list. */
  async function setSubscribed(name: string, subscribed: boolean) {
    await api(`/boards/${name}/subscribe`, { method: subscribed ? 'POST' : 'DELETE' })
    // not awaited: the button should not wait for the list
    refreshNuxtData('sidebar-my-boards')
  }

  function mySubscriptions(params: { limit?: number, page?: number } = {}) {
    return api<{ data: Board[] }>('/me/board-subscriptions', { query: params })
  }

  return {
    list,
    search,
    show,
    myBoards,
    checkNameAvailability,
    create,
    update,
    destroy,
    uploadBanner,
    deleteBanner,
    uploadAvatar,
    deleteAvatar,
    setSubscribed,
    mySubscriptions
  }
}
