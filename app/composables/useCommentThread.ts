import type { InjectionKey, Ref } from 'vue'
import type { Comment as PostComment } from './useComments'

// `Comment` alone would be the DOM node type here.
export type ThreadComment = PostComment | TestComment

/** What React's Post.jsx passed down through every CommentCard as props. */
export interface CommentThreadContext {
  itemType: 'post' | 'test'
  community: string
  itemId: string
  activeReplyId: Ref<number | null>
  submitComment: (parentId: number | null, body: string) => Promise<boolean>
  deleteComment: (comment: ThreadComment) => void
  reportComment: (comment: ThreadComment) => void
  refresh: () => Promise<unknown>
}

export const COMMENT_THREAD_KEY: InjectionKey<CommentThreadContext> = Symbol('comment-thread')

export function useCommentThread() {
  const ctx = inject(COMMENT_THREAD_KEY)
  if (!ctx) throw new Error('useCommentThread() used outside a post page')
  return ctx
}
