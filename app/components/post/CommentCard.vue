<script setup lang="ts">
// 1:1 port of CommentCard.jsx: avatar + thread line, body or inline editor,
// like / reply, reply box, and the collapsible direct replies.
const NuxtLink = resolveComponent('NuxtLink')

const props = defineProps<{ comment: ThreadComment, repliesOpen?: boolean }>()

const api = useApi()
const auth = useAuthStore()
const ctx = useCommentThread()
const { show: showToast } = useAppToast()

const replyText = ref('')
const repliesShown = ref(props.repliesOpen)
// the card is reused when moving between the list and a single thread
watch(() => props.repliesOpen, (v) => {
  repliesShown.value = v
})
const isEditing = ref(false)
const editText = ref(props.comment.body)
const updating = ref(false)

const liked = ref(!!props.comment.youLiked)
const likesCount = ref(props.comment.likes_count)
watch(() => props.comment.youLiked, (v) => {
  liked.value = !!v
})
watch(() => props.comment.likes_count, (v) => {
  likesCount.value = v
})
watch(() => [props.comment.id, props.comment.body], () => {
  isEditing.value = false
  editText.value = props.comment.body
})

const isReplying = computed(() => ctx.activeReplyId.value === props.comment.id)
const children = computed(() => props.comment.direct_children ?? [])
const username = computed(() => props.comment.author?.username ?? '[deleted]')

function toggleReply() {
  // React showed "✕ Cancel" with no input when logged out; send to login instead.
  if (!auth.isLoggedIn) return navigateTo('/login')
  ctx.activeReplyId.value = isReplying.value ? null : props.comment.id
  replyText.value = ''
}

async function submitReply() {
  if (!replyText.value.trim()) return
  const body = replyText.value
  replyText.value = ''
  ctx.activeReplyId.value = null
  await ctx.submitComment(props.comment.id, body)
}

function onReplyKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submitReply()
  }
}

async function toggleLike() {
  if (!auth.isLoggedIn) return navigateTo('/login')
  try {
    const url = ctx.itemType === 'test' ? `/testcomments/${props.comment.id}/likes` : `/comments/${props.comment.id}/likes`
    const res = await api<{ toggle: boolean }>(url, { method: 'POST' })
    liked.value = res.toggle
    likesCount.value += res.toggle ? 1 : -1
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  }
}

function startEdit() {
  isEditing.value = true
  editText.value = props.comment.body
}

function cancelEdit() {
  isEditing.value = false
  editText.value = props.comment.body
}

async function saveEdit() {
  if (!editText.value.trim() || editText.value === props.comment.body) {
    isEditing.value = false
    return
  }
  updating.value = true
  try {
    const base = ctx.itemType === 'test'
      ? `/boards/${ctx.community}/tests/${ctx.itemId}/comments`
      : `/boards/${ctx.community}/posts/${ctx.itemId}/comments`
    await api(`${base}/${props.comment.id}`, { method: 'PUT', body: { body: editText.value.trim() } })
    isEditing.value = false
    await ctx.refresh()
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  } finally {
    updating.value = false
  }
}

function onEditKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') cancelEdit()
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveEdit()
}

function autoResize(e: Event, max: number) {
  const el = e.target as HTMLTextAreaElement
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, max)}px`
}

const vFocus = { mounted: (el: HTMLElement) => el.focus() }
</script>

<template>
  <div>
    <div class="flex gap-3">
      <!-- Avatar and thread line -->
      <div class="flex flex-col items-center gap-2">
        <NuxtLink
          :to="comment.author ? `/users/${comment.author.username}` : undefined"
          class="w-10 h-10 rounded-full overflow-hidden shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
        >
          <UserAvatar
            :hash="comment.author?.avatar?.file_hash"
            :alt="`${username}'s profile picture`"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </NuxtLink>
        <div
          v-if="comment.direct_children_count > 0"
          class="w-0.5 bg-neutral-300 dark:bg-neutral-700 flex-1 min-h-[20px]"
        />
      </div>

      <!-- Content -->
      <div class="w-full flex flex-col gap-3">
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <NuxtLink
                :to="comment.author ? `/users/${comment.author.username}` : undefined"
                class="text-xs font-bold text-neutral-900 dark:text-neutral-100 hover:underline cursor-pointer"
              >
                u/{{ username }}
              </NuxtLink>
              <!-- Link to this thread. Posts only: the API cannot serve a single
                   test comment yet (UnimeSpaceApi#29). -->
              <component
                :is="ctx.itemType === 'post' ? NuxtLink : 'span'"
                v-bind="ctx.itemType === 'post' ? { to: { query: { comment: comment.id } }, title: 'Link to this comment' } : {}"
                class="hover:underline"
              >
                <RelativeTime
                  :date="comment.created_at"
                  class="flex items-center text-[12px] text-neutral-600 dark:text-neutral-400"
                />
              </component>
            </div>
            <PostCommentMenu
              :comment="comment"
              @edit="startEdit"
              @delete="ctx.deleteComment(comment)"
              @report="ctx.reportComment(comment)"
            />
          </div>

          <div
            v-if="isEditing"
            class="flex flex-col gap-2"
          >
            <textarea
              v-model="editText"
              v-focus
              rows="3"
              class="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder-neutral-500 resize-none"
              style="min-height: 60px; max-height: 200px"
              @keydown="onEditKeydown"
              @input="autoResize($event, 200)"
            />
            <div class="flex items-center gap-2">
              <button
                type="button"
                :disabled="!editText.trim() || updating"
                class="px-4 py-1.5 bg-blue-500 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm rounded-lg font-medium hover:bg-blue-600 dark:hover:bg-neutral-900 dark:border dark:border-neutral-100 dark:hover:text-neutral-100 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 dark:disabled:hover:text-neutral-900 dark:disabled:border-neutral-700 disabled:cursor-not-allowed transition-colors"
                @click="saveEdit"
              >
                {{ updating ? 'Saving...' : 'Save' }}
              </button>
              <button
                type="button"
                :disabled="updating"
                class="px-4 py-1.5 text-neutral-700 dark:text-neutral-200 text-sm rounded-lg font-medium hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-50 transition-colors"
                @click="cancelEdit"
              >
                Cancel
              </button>
            </div>
          </div>
          <div
            v-else
            class="text-sm text-neutral-900 dark:text-neutral-100 leading-relaxed"
          >
            {{ comment.body }}
          </div>

          <div
            v-if="!isEditing"
            class="flex items-center gap-3 text-xs font-bold text-neutral-500 dark:text-neutral-400"
          >
            <button
              type="button"
              class="flex items-center gap-1 hover:bg-neutral-100 dark:hover:bg-neutral-700 px-1 py-0.5 rounded transition-colors"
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
                :class="liked ? 'text-red-500 fill-red-500' : ''"
                aria-hidden="true"
              ><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
              <span :class="liked ? 'text-red-500' : ''">{{ likesCount }}</span>
            </button>
            <button
              type="button"
              class="hover:bg-neutral-100 dark:hover:bg-neutral-700 px-2 py-0.5 rounded transition-colors"
              @click="toggleReply"
            >
              {{ isReplying ? '✕ Cancel' : 'Reply' }}
            </button>
          </div>
        </div>

        <!-- Reply input -->
        <div
          v-if="auth.isLoggedIn && isReplying"
          class="flex items-end gap-2"
        >
          <textarea
            v-model="replyText"
            v-focus
            :placeholder="`Reply to u/${username}...`"
            rows="1"
            class="flex-1 px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-neutral-900 focus:border-neutral-300 dark:focus:border-neutral-600 focus:ring-4 focus:ring-neutral-100 dark:focus:ring-0 transition resize-none overflow-hidden"
            style="min-height: 40px; max-height: 120px"
            @keydown="onReplyKeydown"
            @input="autoResize($event, 120)"
          />
          <button
            type="button"
            :disabled="!replyText.trim()"
            class="px-4 h-10 bg-blue-500 dark:bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-600 dark:hover:bg-blue-700 disabled:bg-neutral-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center text-sm flex-shrink-0"
            aria-label="Send reply"
            @click="submitReply"
          >
            <UIcon
              name="i-lucide-send"
              class="block w-4 h-4"
            />
          </button>
        </div>

        <!-- Nested comments -->
        <div
          v-if="repliesShown && children.length"
          class="space-y-4"
        >
          <PostCommentCard
            v-for="child in children"
            :key="child.id"
            :comment="child"
          />
        </div>

        <!-- Show/hide replies -->
        <div
          v-if="comment.direct_children_count > 0 && children.length"
          class="flex items-center gap-2"
        >
          <div
            class="border border-neutral-300 dark:border-neutral-700 rounded-full p-0.5 text-xs cursor-pointer hover:text-neutral-600 dark:hover:text-neutral-300 text-neutral-500 dark:text-neutral-400"
            role="button"
            :aria-label="repliesShown ? 'Hide replies' : 'Show replies'"
            @click="repliesShown = !repliesShown"
          >
            <UIcon
              :name="repliesShown ? 'i-lucide-minus' : 'i-lucide-plus'"
              class="block size-6"
            />
          </div>
          <p
            v-if="!repliesShown"
            class="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-bold cursor-pointer hover:underline"
            @click="repliesShown = true"
          >
            <span>{{ comment.direct_children_count }}</span>
            <span>{{ comment.direct_children_count === 1 ? 'reply' : 'replies' }}</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
