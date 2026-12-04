export interface Comment {
  id: number
  post_id: number
  board_id: number
  author_id: number | null
  author: BoardAuthorRef | null
  parent_id: number | null
  body: string
  likes_count: number
  direct_children_count: number
  direct_children?: Comment[]
  youLiked?: boolean
  deleted_at?: string | null
  created_at: string
}

export interface CommentListParams {
  oldest?: boolean
  latest?: boolean
  popular?: boolean
  page?: number
  limit?: number
}

export function useComments() {
  const api = useApi()

  function listByPost(boardName: string, postId: number | string, params: CommentListParams = {}) {
    return api<{ data: Comment[] }>(`/boards/${boardName}/posts/${postId}/comments`, { query: params })
  }

  function create(boardName: string, postId: number | string, payload: { body: string, parent_id?: number }) {
    return api<Comment>(`/boards/${boardName}/posts/${postId}/comments`, { method: 'POST', body: payload })
  }

  function update(boardName: string, postId: number | string, commentId: number, payload: { body: string }) {
    return api<{ data: Comment }>(`/boards/${boardName}/posts/${postId}/comments/${commentId}`, { method: 'PUT', body: payload })
  }

  function destroy(boardName: string, postId: number | string, commentId: number) {
    return api(`/boards/${boardName}/posts/${postId}/comments/${commentId}`, { method: 'DELETE' })
  }

  function toggleLike(commentId: number) {
    return api<{ toggle: boolean }>(`/comments/${commentId}/likes`, { method: 'POST' })
  }

  function myComments() {
    return api<{ data: Comment[] }>('/comments/my')
  }

  return { listByPost, create, update, destroy, toggleLike, myComments }
}

/** Flattens the API's one-level `direct_children` eager-load and nests ALL replies
 * (including grandchildren fetched flat) by parent_id, client-side. */
export function nestComments(flat: Comment[]): Comment[] {
  const byId = new Map<number, Comment & { direct_children: Comment[] }>()
  const roots: Comment[] = []

  // Flatten every comment we were given (top-level + already-nested one level) into a single pool.
  const pool: Comment[] = []
  const visit = (c: Comment) => {
    pool.push(c)
    c.direct_children?.forEach(visit)
  }
  flat.forEach(visit)

  for (const c of pool) {
    byId.set(c.id, { ...c, direct_children: [] })
  }
  for (const c of byId.values()) {
    if (c.parent_id && byId.has(c.parent_id)) {
      byId.get(c.parent_id)!.direct_children.push(c)
    } else if (!c.parent_id) {
      roots.push(c)
    }
  }
  return roots
}
