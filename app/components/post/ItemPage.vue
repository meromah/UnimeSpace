<script setup lang="ts">
// 1:1 port of Post.jsx (+ PostHeader, PostContent, PostActions, CommentsList and
// the useHandlePostPage hook). One page for a board's posts and tests.
// Top-level comments are paged (?cpage=N, oldest first); ?comment=ID shows one
// thread. The item itself is shown either way.
import { COMMENT_THREAD_KEY } from '~/composables/useCommentThread'
import type { Comment as PostComment } from '~/composables/useComments'

const props = defineProps<{
  itemType: 'post' | 'test'
  community: string
  itemId: string
}>()

const api = useApi()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { show: showToast } = useAppToast()

const isPost = computed(() => props.itemType === 'post')
const communityPrefix = 'b/'
const communityHref = computed(() => `/boards/${props.community}`)
// where "back" leads: the tab of the board page this item is listed on
const listHref = computed(() => (isPost.value ? communityHref.value : `${communityHref.value}?tab=tests`))
const itemHref = computed(() => `${communityHref.value}/${isPost.value ? 'posts' : 'tests'}/${props.itemId}`)

type Item = (Post | Test) & {
  board?: { name: string, avatar?: FileHashRef | null }
}

const COMMENTS_LIMIT = 20
const commentPage = computed(() => Math.max(1, Math.floor(Number(route.query.cpage)) || 1))
const threadId = computed(() => {
  const id = Number(route.query.comment)
  return Number.isInteger(id) && id > 0 ? id : null
})

async function fetchComments(): Promise<{ data: ThreadComment[] }> {
  if (!threadId.value) {
    return api<{ data: ThreadComment[] }>(`${itemHref.value}/comments`, {
      query: { page: commentPage.value, limit: COMMENTS_LIMIT }
    })
  }
  const res = await api<{ data: ThreadComment | null }>(`${itemHref.value}/comments/${threadId.value}`)
  // The API does not check that the comment belongs to this item.
  const owner = res.data as { post_id?: number, test_id?: number } | null
  if (!res.data || (isPost.value ? owner?.post_id : owner?.test_id) !== Number(props.itemId)) {
    throw createError({ statusCode: 404, data: { message: 'This comment is not part of this page.' } })
  }
  return { data: [res.data] }
}

// The API serves the item and its comments separately; request both at once
// so the server render waits for the slower one, not for both in a row.
const [
  { data: itemData, error: itemError, refresh: refreshItem },
  { data: commentsData, status: commentsStatus, error: commentsError, refresh: refreshComments }
] = await Promise.all([
  useAsyncData(
    `item-page-${props.itemType}-${props.community}-${props.itemId}`,
    () => api<{ data: Item }>(itemHref.value)
  ),
  useAsyncData(
    () => `item-page-${props.itemType}-${props.community}-${props.itemId}-comments-${threadId.value ? `thread-${threadId.value}` : `page-${commentPage.value}`}`,
    fetchComments
  )
])

const itemStatus = computed(() => (itemError.value as { statusCode?: number } | null)?.statusCode)
if (import.meta.server && itemStatus.value === 404) {
  setResponseStatus(useRequestEvent()!, 404)
}

const item = computed(() => itemData.value?.data ?? null)
const post = computed(() => item.value as Post & Item)
const test = computed(() => item.value as Test & Item)
const communityRef = computed(() => item.value?.board)

useSeoMeta({
  title: () => item.value?.title,
  description: () => (isPost.value ? post.value?.body : test.value?.description)?.slice(0, 160) || undefined
})

// React polled the comments every 15s and on window focus.
if (import.meta.client) {
  useIntervalFn(() => refreshComments(), 15_000)
  useEventListener(window, 'focus', () => refreshComments())
}

const comments = computed(() => {
  let list = (commentsData.value?.data ?? []) as PostComment[]
  // a linked reply has a parent: show it as the root of its own thread
  if (threadId.value) list = list.map(c => ({ ...c, parent_id: null }))
  return nestComments(list) as ThreadComment[]
})
const threadParentId = computed(() => (threadId.value ? commentsData.value?.data[0]?.parent_id ?? null : null))
// The API sends no total: a full page means there may be another one.
const hasMoreComments = computed(() => !threadId.value && (commentsData.value?.data.length ?? 0) >= COMMENTS_LIMIT)

const commentsSection = useTemplateRef<HTMLElement>('commentsSection')
if (import.meta.client) {
  watch([commentPage, threadId], async () => {
    await nextTick()
    commentsSection.value?.scrollIntoView({ block: 'start' })
  })
}

// --- like ---------------------------------------------------------------
const liked = ref(false)
const likesCount = ref(0)
const commentsCount = ref(0)
watch(item, (v) => {
  liked.value = !!v?.youLiked
  likesCount.value = v?.likes_count ?? 0
  commentsCount.value = v?.comments_count ?? 0
}, { immediate: true })

async function toggleLike() {
  if (!auth.isLoggedIn) return navigateTo('/login')
  try {
    const res = await api<{ toggle: boolean }>(`${itemHref.value}/likes`, { method: 'POST' })
    liked.value = res.toggle
    likesCount.value += res.toggle ? 1 : -1
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  }
}

// --- attachments (posts only) -------------------------------------------
const images = computed(() => (isPost.value ? post.value?.files ?? [] : []).filter(f => f?.mimetype?.startsWith('image/')))
const files = computed(() => (isPost.value ? post.value?.files ?? [] : []).filter(f => f?.mimetype && !f.mimetype.startsWith('image/')))

// API duration is in seconds; React printed it raw as "N min".
const durationMinutes = computed(() => (test.value?.duration ? Math.round(test.value.duration / 60) : null))

// --- modals -------------------------------------------------------------
const shareOpen = ref(false)
const editOpen = ref(false)
const reportOpen = ref(false)
const deleteOpen = ref(false)
const commentReportTarget = ref<ThreadComment | null>(null)
const commentDeleteTarget = ref<ThreadComment | null>(null)
const commentReportOpen = ref(false)
const commentDeleteOpen = ref(false)

const shareUrl = computed(() => (import.meta.client ? `${window.location.origin}${itemHref.value}` : itemHref.value))

function deleteItem() {
  return api(itemHref.value, { method: 'DELETE' })
}
function onItemDeleted() {
  // React stayed on the page and fell into NotFound; go back to the community instead.
  setTimeout(() => navigateTo(listHref.value, { replace: true }), 500)
}

function deleteSelectedComment() {
  return api(`${itemHref.value}/comments/${commentDeleteTarget.value!.id}`, { method: 'DELETE' })
}
function onCommentDeleted() {
  commentsCount.value = Math.max(0, commentsCount.value - 1)
  refreshComments()
}

// --- comment thread context ---------------------------------------------
const activeReplyId = ref<number | null>(null)

async function submitComment(parentId: number | null, body: string) {
  if (!auth.isLoggedIn) {
    await navigateTo('/login')
    return false
  }
  if (!body.trim()) return false
  try {
    await api(`${itemHref.value}/comments`, { method: 'POST', body: { parent_id: parentId, body } })
    commentsCount.value += 1
    activeReplyId.value = null
    await refreshComments()
    // oldest first: a new top-level comment goes to the end of the list
    if (parentId === null && hasMoreComments.value) showToast('Comment posted. It is on the last page of comments.')
    return true
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
    return false
  }
}

provide(COMMENT_THREAD_KEY, {
  itemType: props.itemType,
  community: props.community,
  itemId: props.itemId,
  activeReplyId,
  submitComment,
  deleteComment: (comment) => {
    commentDeleteTarget.value = comment
    commentDeleteOpen.value = true
  },
  reportComment: (comment) => {
    commentReportTarget.value = comment
    commentReportOpen.value = true
  },
  refresh: () => refreshComments()
})

function goBack() {
  if (window.history.state?.back) router.back()
  else navigateTo(listHref.value)
}
</script>

<template>
  <AppNotFound v-if="itemStatus === 404" />
  <AppErrorDisplay
    v-else-if="itemError"
    :error="itemError"
  />
  <div
    v-else-if="item"
    class="min-h-screen bg-primary-bg dark:bg-neutral-950"
  >
    <div class="w-full md:max-w-4xl md:mx-auto sm:px-4 md:px-8 md:py-8">
      <div class="bg-white dark:bg-neutral-900 md:rounded-lg md:border md:border-gray-200 dark:md:border-neutral-700 overflow-hidden">
        <!-- Header -->
        <div class="px-4 border-b border-neutral-200 dark:border-neutral-700">
          <div class="flex items-center justify-between gap-2 py-4">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex items-center text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors font-medium cursor-pointer"
                aria-label="Go back"
                @click="goBack"
              >
                <UIcon
                  name="i-lucide-chevron-left"
                  class="block size-6"
                />
              </button>
              <div class="flex items-center gap-3">
                <NuxtLink
                  :to="item.author ? `/users/${item.author.username}` : undefined"
                  class="w-12 h-12 rounded-full overflow-hidden border-4 border-white bg-white dark:border-neutral-900 dark:bg-neutral-900"
                >
                  <CommunityAvatar
                    :hash="communityRef?.avatar?.file_hash"
                    :name="communityRef?.name ?? community"
                    alt="Board avatar"
                    gradient-class="bg-gradient-to-br from-purple-500 to-pink-500"
                    size-class="font-bold text-lg"
                  />
                </NuxtLink>
                <div>
                  <NuxtLink
                    :to="communityHref"
                    class="block w-full text-primary-blue dark:text-neutral-200 dark:font-semibold text-base cursor-pointer hover:underline truncate font-medium"
                  >
                    {{ communityPrefix }}{{ communityRef?.name ?? community }}
                  </NuxtLink>
                  <p class="text-[12px] flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
                    <NuxtLink
                      v-if="item.author"
                      :to="`/users/${item.author.username}`"
                      class="cursor-pointer hover:underline"
                    >
                      u/{{ item.author.username }}
                    </NuxtLink>
                    <span v-else>[deleted]</span>
                    <RelativeTime
                      :date="item.created_at"
                      class="flex items-center text-neutral-700 dark:text-neutral-400 ml-1"
                    />
                  </p>
                </div>
              </div>
            </div>
            <PostMenu
              :item="item"
              :item-type="itemType"
              @edit="editOpen = true"
              @delete="deleteOpen = true"
              @report="reportOpen = true"
            />
          </div>
        </div>

        <!-- Content -->
        <div class="p-4 sm:px-6 md:px-8">
          <section>
            <div
              v-if="!isPost"
              class="flex flex-col gap-2"
            >
              <div>
                <h4 class="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
                  {{ test.title }}
                </h4>
                <div class="mb-4">
                  <MarkdownViewer :source="test.description" />
                </div>
                <div class="flex flex-wrap gap-3 mb-4 text-sm text-neutral-500 dark:text-neutral-400">
                  <div
                    v-if="test.questions_count !== undefined"
                    class="flex items-center gap-1"
                  >
                    <UIcon
                      name="i-lucide-file-question"
                      class="w-4 h-4"
                    />
                    <span>{{ test.questions_count }} questions</span>
                    <UIcon
                      name="i-lucide-circle-check"
                      class="w-4 h-4"
                    />
                    <span>{{ test.submissions_count }} submissions</span>
                  </div>
                  <div
                    v-if="durationMinutes"
                    class="flex items-center gap-1"
                  >
                    <UIcon
                      name="i-lucide-clock"
                      class="w-4 h-4"
                    />
                    <span>{{ durationMinutes }} min</span>
                  </div>
                </div>
                <NuxtLink
                  :to="`${itemHref}/take`"
                  class="rounded bg-primary-blue text-white text-sm hover:bg-primary-blue/90 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:bg-neutral-100 dark:text-neutral-900 font-medium cursor-pointer dark:hover:bg-neutral-900 dark:hover:text-neutral-100 px-6 py-2 flex items-center justify-center gap-2 w-full sm:w-fit sm:float-end"
                >
                  <UIcon
                    name="i-lucide-play"
                    class="w-4 h-4"
                  />
                  Start Test
                </NuxtLink>
              </div>
            </div>
            <div
              v-else
              class="flex flex-col"
            >
              <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 pb-3 border-b border-neutral-200 dark:border-neutral-700">
                {{ post.title }}
              </h2>
              <MarkdownViewer :source="post.body" />
              <FeedPostImages
                v-if="images.length"
                :images="images"
              />
              <FeedPostFiles
                v-if="files.length"
                :files="files"
              />
            </div>
          </section>
        </div>

        <!-- Actions -->
        <div class="px-4 sm:px-6 md:px-8 py-3 border-t border-neutral-100 dark:border-neutral-700">
          <div class="flex items-center gap-4 text-neutral-600 dark:text-neutral-200 text-sm">
            <button
              type="button"
              class="flex items-center gap-2 hover:text-red-500 p-2 -m-2 rounded focus:outline-none"
              :title="liked ? 'Unlike' : 'Like'"
              :aria-label="`${likesCount} likes`"
              @click="toggleLike"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                :fill="liked ? 'currentColor' : 'none'"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="transition-colors cursor-pointer"
                :class="liked ? 'text-red-500 fill-red-500' : ''"
                aria-hidden="true"
              ><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
              <span
                class="transition-colors duration-200"
                :class="liked ? 'text-red-500' : ''"
              >{{ likesCount }}</span>
            </button>
            <button
              type="button"
              class="flex items-center gap-2 text-neutral-600 dark:text-neutral-100 hover:text-neutral-900 dark:hover:text-neutral-300 p-2 -m-2 rounded transition-colors duration-200 focus:outline-none cursor-pointer"
              title="Share"
              @click.stop="shareOpen = true"
            >
              <UIcon
                name="i-lucide-share-2"
                class="block size-6"
              />
            </button>
          </div>
        </div>

        <!-- Comments -->
        <div
          ref="commentsSection"
          class="border-t border-gray-200 dark:border-neutral-700 p-4 sm:p-6 md:p-8 flex flex-col gap-6"
        >
          <PostCommentForm v-if="!threadId" />

          <div
            v-else
            class="flex flex-wrap items-center gap-4 text-sm"
          >
            <span class="text-neutral-600 dark:text-neutral-400">You are viewing a single comment thread.</span>
            <NuxtLink
              :to="{ query: {} }"
              class="font-medium text-primary-blue dark:text-neutral-100 underline"
            >
              All comments
            </NuxtLink>
            <NuxtLink
              v-if="threadParentId"
              :to="{ query: { comment: threadParentId } }"
              class="font-medium text-primary-blue dark:text-neutral-100 underline"
            >
              Parent comment
            </NuxtLink>
          </div>

          <AppErrorDisplay
            v-if="commentsError && !commentsData"
            :error="commentsError"
          />
          <p
            v-else-if="commentsStatus === 'pending' && !commentsData"
            class="text-sm text-neutral-500 dark:text-neutral-400"
          >
            Loading comments…
          </p>
          <template v-else>
            <h4 class="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2 text-base">
              <UIcon
                name="i-lucide-message-circle"
                class="block size-6 text-neutral-600 dark:text-neutral-400"
              />
              <span>Comments ({{ commentsCount || 0 }})</span>
            </h4>
            <div class="space-y-4">
              <template v-if="comments.length">
                <PostCommentCard
                  v-for="comment in comments"
                  :key="comment.id"
                  :comment="comment"
                  :replies-open="!!threadId"
                />
              </template>
              <FeedPastEnd
                v-else-if="commentPage > 1 && !threadId"
                :page="commentPage"
                query-key="cpage"
              />
              <div
                v-else
                class="flex flex-col items-center gap-3 py-8 text-neutral-500 dark:text-neutral-400"
              >
                <UIcon
                  name="i-lucide-message-circle"
                  class="block size-6 opacity-50"
                />
                <p class="text-sm">
                  No comments yet. Be the first to comment!
                </p>
              </div>
            </div>
            <FeedPagination
              v-if="!threadId && comments.length"
              :page="commentPage"
              :has-more="hasMoreComments"
              query-key="cpage"
            />
          </template>
        </div>
      </div>
    </div>

    <PostShareModal
      :open="shareOpen"
      :url="shareUrl"
      :title="item.title"
      @close="shareOpen = false"
    />
    <PostEditPostModal
      :open="editOpen"
      :item="item"
      :community="community"
      :item-type="itemType"
      @close="editOpen = false"
      @saved="refreshItem()"
    />
    <PostReportModal
      :open="reportOpen"
      :target-id="item.id"
      :item-type="itemType"
      @close="reportOpen = false"
    />
    <PostReportModal
      :open="commentReportOpen"
      :target-id="commentReportTarget?.id"
      item-type="comment"
      @close="commentReportOpen = false"
    />
    <PostDeleteModal
      :open="commentDeleteOpen"
      :confirm="deleteSelectedComment"
      item-type="comment"
      @close="commentDeleteOpen = false"
      @success="onCommentDeleted"
    />
    <PostDeleteModal
      :open="deleteOpen"
      :confirm="deleteItem"
      item-type="post"
      @close="deleteOpen = false"
      @success="onItemDeleted"
    />
  </div>
</template>
