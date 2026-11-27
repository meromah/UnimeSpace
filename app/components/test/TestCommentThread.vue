<script setup lang="ts">
interface CommentNode extends TestComment {
  children: CommentNode[]
}

defineProps<{
  comments: CommentNode[]
  currentUserId?: number
  depth?: number
}>()

const emit = defineEmits<{
  reply: [comment: TestComment]
  edit: [comment: TestComment, body: string]
  delete: [comment: TestComment]
  like: [comment: TestComment]
}>()

const editingId = ref<number | null>(null)
const editBody = ref('')
const replyingId = ref<number | null>(null)
const replyBody = ref('')

function startEdit(comment: TestComment) {
  editingId.value = comment.id
  editBody.value = comment.body
}

function submitEdit(comment: TestComment) {
  emit('edit', comment, editBody.value)
  editingId.value = null
}

function startReply(comment: TestComment) {
  replyingId.value = comment.id
  replyBody.value = ''
}

function submitReply(comment: TestComment) {
  emit('reply', { ...comment, body: replyBody.value } as TestComment)
  replyingId.value = null
}
</script>

<template>
  <div
    class="space-y-4"
    :class="depth ? 'ml-6 border-l border-default pl-4' : ''"
  >
    <div
      v-for="node in comments"
      :key="node.id"
    >
      <div class="flex gap-3">
        <UAvatar
          :alt="node.author?.username"
          size="sm"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-medium text-sm">{{ node.author?.username ?? '[deleted user]' }}</span>
            <span class="text-xs text-muted">{{ new Date(node.created_at).toLocaleString() }}</span>
          </div>

          <p
            v-if="node.deleted_at"
            class="text-sm text-muted italic mt-1"
          >
            [deleted]
          </p>
          <UTextarea
            v-else-if="editingId === node.id"
            v-model="editBody"
            class="w-full mt-1"
            autoresize
          />
          <p
            v-else
            class="text-sm mt-1 whitespace-pre-wrap"
          >
            {{ node.body }}
          </p>

          <div
            v-if="!node.deleted_at"
            class="flex items-center gap-3 mt-1"
          >
            <template v-if="editingId === node.id">
              <UButton
                size="xs"
                @click="submitEdit(node)"
              >
                Save
              </UButton>
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                @click="editingId = null"
              >
                Cancel
              </UButton>
            </template>
            <template v-else>
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-heart"
                @click="emit('like', node)"
              >
                {{ node.likes_count }}
              </UButton>
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                @click="startReply(node)"
              >
                Reply
              </UButton>
              <UButton
                v-if="currentUserId && currentUserId === node.author_id"
                size="xs"
                variant="ghost"
                color="neutral"
                @click="startEdit(node)"
              >
                Edit
              </UButton>
              <UButton
                v-if="currentUserId && currentUserId === node.author_id"
                size="xs"
                variant="ghost"
                color="error"
                @click="emit('delete', node)"
              >
                Delete
              </UButton>
            </template>
          </div>

          <div
            v-if="replyingId === node.id"
            class="mt-2 flex gap-2"
          >
            <UTextarea
              v-model="replyBody"
              placeholder="Write a reply..."
              class="w-full"
              autoresize
            />
            <UButton
              size="xs"
              @click="submitReply(node)"
            >
              Post
            </UButton>
          </div>

          <TestCommentThread
            v-if="node.children?.length"
            :comments="node.children"
            :current-user-id="currentUserId"
            :depth="(depth ?? 0) + 1"
            class="mt-4"
            @reply="(...args) => emit('reply', ...args)"
            @edit="(...args) => emit('edit', ...args)"
            @delete="(...args) => emit('delete', ...args)"
            @like="(...args) => emit('like', ...args)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
