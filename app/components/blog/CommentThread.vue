<script setup lang="ts">
const props = defineProps<{
  comments: Comment[]
  boardName: string
  postId: number | string
}>()

const emit = defineEmits<{ refresh: [] }>()

const auth = useAuthStore()
const comments = useComments()
const toast = useToast()

const replyingTo = ref<number | null>(null)
const editingId = ref<number | null>(null)
const busyId = ref<number | null>(null)

function isDeleted(c: Comment) {
  return !!c.deleted_at
}

async function submitReply(parentId: number, body: string) {
  try {
    await comments.create(props.boardName, props.postId, { body, parent_id: parentId })
    replyingTo.value = null
    emit('refresh')
  } catch (error) {
    toast.add({ title: 'Could not post reply', description: apiErrorMessage(error), color: 'error' })
  }
}

async function submitEdit(comment: Comment, body: string) {
  try {
    await comments.update(props.boardName, props.postId, comment.id, { body })
    editingId.value = null
    emit('refresh')
  } catch (error) {
    toast.add({ title: 'Could not update comment', description: apiErrorMessage(error), color: 'error' })
  }
}

async function destroy(comment: Comment) {
  busyId.value = comment.id
  try {
    await comments.destroy(props.boardName, props.postId, comment.id)
    emit('refresh')
  } catch (error) {
    toast.add({ title: 'Could not delete comment', description: apiErrorMessage(error), color: 'error' })
  } finally {
    busyId.value = null
  }
}

async function toggleLike(comment: Comment) {
  if (!auth.isLoggedIn) {
    toast.add({ title: 'Log in to like comments', color: 'warning' })
    return
  }
  try {
    await comments.toggleLike(comment.id)
    emit('refresh')
  } catch (error) {
    toast.add({ title: 'Could not like comment', description: apiErrorMessage(error), color: 'error' })
  }
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-for="comment in comments"
      :key="comment.id"
      class="border-l-2 border-default pl-4"
    >
      <BlogAuthorChip
        v-if="!isDeleted(comment)"
        :author="comment.author"
        :date="comment.created_at"
        size="xs"
      />
      <div
        v-else
        class="flex items-center gap-2 text-xs text-muted italic"
      >
        <UIcon name="i-lucide-ban" /> comment deleted
      </div>

      <div
        v-if="editingId === comment.id"
        class="mt-1"
      >
        <BlogCommentForm
          :initial-value="comment.body"
          submit-label="Save"
          autofocus
          @submit="(body) => submitEdit(comment, body)"
          @cancel="editingId = null"
        />
      </div>
      <p
        v-if="editingId !== comment.id"
        class="text-sm mt-1 whitespace-pre-line"
        :class="{ 'italic text-muted': isDeleted(comment) }"
      >
        {{ isDeleted(comment) ? '[deleted]' : comment.body }}
      </p>

      <div
        v-if="!isDeleted(comment)"
        class="flex items-center gap-1 mt-1"
      >
        <BlogLikeButton
          :liked="false"
          :count="comment.likes_count"
          size="xs"
          @toggle="toggleLike(comment)"
        />
        <UButton
          v-if="auth.isLoggedIn"
          variant="ghost"
          color="neutral"
          size="xs"
          icon="i-lucide-reply"
          @click="replyingTo = replyingTo === comment.id ? null : comment.id"
        >
          Reply
        </UButton>
        <UButton
          v-if="auth.user?.id === comment.author_id"
          variant="ghost"
          color="neutral"
          size="xs"
          icon="i-lucide-pencil"
          @click="editingId = comment.id"
        >
          Edit
        </UButton>
        <UButton
          v-if="auth.user?.id === comment.author_id"
          variant="ghost"
          color="error"
          size="xs"
          icon="i-lucide-trash-2"
          :loading="busyId === comment.id"
          @click="destroy(comment)"
        >
          Delete
        </UButton>
      </div>

      <div
        v-if="replyingTo === comment.id"
        class="mt-2"
      >
        <BlogCommentForm
          submit-label="Reply"
          autofocus
          @submit="(body) => submitReply(comment.id, body)"
          @cancel="replyingTo = null"
        />
      </div>

      <BlogCommentThread
        v-if="comment.direct_children?.length"
        :comments="comment.direct_children"
        :board-name="boardName"
        :post-id="postId"
        class="mt-3"
        @refresh="emit('refresh')"
      />
    </div>
  </div>
</template>
