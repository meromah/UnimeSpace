export interface PostFileRef {
  hash: string
  filename: string
  mimetype: string
  size: number
  created_at: string
}

export interface Post {
  id: number
  board_id: number
  author_id: number | null
  author: BoardAuthorRef | null
  board?: { id: number, name: string, banner?: BoardFileRef | null, avatar?: BoardFileRef | null }
  title: string
  body: string | null
  files?: PostFileRef[]
  likes_count: number
  comments_count: number
  youLiked?: boolean
  created_at: string
}

export interface PostListParams {
  author?: string
  latest?: boolean
  oldest?: boolean
  popular?: boolean
  hot?: boolean
  limit?: number
  page?: number
}

export function usePosts() {
  const api = useApi()

  function list(params: PostListParams = {}) {
    return api<{ data: Post[], liked: number[] }>('/posts', { query: params })
  }

  function search(query: string, params: { limit?: number, page?: number } = {}) {
    return api<{ data: Post[], liked: number[] }>('/posts/search', { query: { search: query, ...params } })
  }

  function myPosts() {
    return api<{ data: Post[] }>('/posts/my')
  }

  function listByBoard(boardName: string, params: PostListParams = {}) {
    return api<{ data: Post[], liked: number[] }>(`/boards/${boardName}/posts`, { query: params })
  }

  function show(boardName: string, postId: number | string) {
    return api<{ data: Post }>(`/boards/${boardName}/posts/${postId}`)
  }

  function create(boardName: string, payload: { title: string, body?: string }) {
    return api<{ data: Post }>(`/boards/${boardName}/posts`, { method: 'POST', body: payload })
  }

  function update(boardName: string, postId: number | string, payload: { title?: string, body?: string }) {
    return api<{ data: Post }>(`/boards/${boardName}/posts/${postId}`, { method: 'PUT', body: payload })
  }

  function destroy(boardName: string, postId: number | string) {
    return api(`/boards/${boardName}/posts/${postId}`, { method: 'DELETE' })
  }

  function toggleLike(boardName: string, postId: number | string) {
    return api<{ toggle: boolean }>(`/boards/${boardName}/posts/${postId}/likes`, { method: 'POST' })
  }

  return { list, search, myPosts, listByBoard, show, create, update, destroy, toggleLike }
}
