<script setup lang="ts">
interface CommentNode extends TestComment {
  children: CommentNode[]
}

const route = useRoute()
const api = useApi()
const auth = useAuthStore()
const toast = useToast()

const descName = route.params.name as string
const testId = route.params.test as string

const { data, refresh } = await useAsyncData(`test-${testId}`, () =>
  api<{ data: Test }>(`/descs/${descName}/tests/${testId}`)
)

if (!data.value?.data) {
  throw createError({ statusCode: 404, statusMessage: 'Test not found' })
}

useSeoMeta({
  title: () => data.value?.data?.title,
  description: () => data.value?.data?.description ?? undefined
})

const test = computed(() => data.value!.data)
const isAuthor = computed(() => auth.isLoggedIn && auth.user?.id === test.value.author_id)

const breadcrumbItems = computed(() => [
  { label: 'Tests', to: '/descs', icon: 'i-lucide-code-2' },
  { label: descName, to: `/descs/${descName}` },
  { label: test.value.title }
])

const { data: commentsData, refresh: refreshComments } = await useAsyncData(
  `test-${testId}-comments`,
  () => api<{ data: TestComment[] }>(`/descs/${descName}/tests/${testId}/comments`, { query: { limit: 100 } })
)

const commentTree = computed<CommentNode[]>(() => {
  const all = commentsData.value?.data ?? []
  const byId = new Map<number, CommentNode>(all.map(c => [c.id, { ...c, children: [] }]))
  const roots: CommentNode[] = []
  for (const node of byId.values()) {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
})

const newCommentBody = ref('')
async function postComment() {
  if (!newCommentBody.value.trim()) return
  try {
    await api(`/descs/${descName}/tests/${testId}/comments`, {
      method: 'POST',
      body: { body: newCommentBody.value }
    })
    newCommentBody.value = ''
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not post comment', description: apiErrorMessage(error), color: 'error' })
  }
}

async function handleReply(comment: TestComment) {
  try {
    await api(`/descs/${descName}/tests/${testId}/comments`, {
      method: 'POST',
      body: { body: comment.body, parent_id: comment.id }
    })
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not reply', description: apiErrorMessage(error), color: 'error' })
  }
}

async function handleEdit(comment: TestComment, body: string) {
  try {
    await api(`/descs/${descName}/tests/${testId}/comments/${comment.id}`, { method: 'PUT', body: { body } })
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not edit comment', description: apiErrorMessage(error), color: 'error' })
  }
}

async function handleDelete(comment: TestComment) {
  try {
    await api(`/descs/${descName}/tests/${testId}/comments/${comment.id}`, { method: 'DELETE' })
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not delete comment', description: apiErrorMessage(error), color: 'error' })
  }
}

async function handleLike(comment: TestComment) {
  try {
    await api(`/testcomments/${comment.id}/likes`, { method: 'POST' })
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not like comment', description: apiErrorMessage(error), color: 'error' })
  }
}

const liking = ref(false)
async function toggleLike() {
  if (!auth.isLoggedIn) return navigateTo(`/login?redirect=/descs/${descName}/tests/${testId}`)
  liking.value = true
  try {
    await api(`/descs/${descName}/tests/${testId}/likes`, { method: 'POST' })
    await refresh()
  } catch (error) {
    toast.add({ title: 'Could not like this test', description: apiErrorMessage(error), color: 'error' })
  } finally {
    liking.value = false
  }
}

const durationLabel = computed(() => {
  if (!test.value.duration) return 'No time limit'
  return `${Math.round(test.value.duration / 60)} minutes`
})
</script>

<template>
  <UContainer
    v-if="test"
    class="py-8 max-w-3xl space-y-6"
  >
    <UBreadcrumb :items="breadcrumbItems" />

    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-2">
          <UBadge
            variant="subtle"
            color="neutral"
          >
            {{ test.desc?.name }}
          </UBadge>
          <UBadge
            v-if="isAuthor"
            variant="subtle"
            :color="test.status === 'published' ? 'success' : 'neutral'"
          >
            {{ test.status ?? 'draft' }}
          </UBadge>
        </div>
        <h1 class="text-2xl font-bold">
          {{ test.title }}
        </h1>
        <p class="text-sm text-muted mt-1">
          by {{ test.author?.username }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <UButton
          v-if="isAuthor"
          :to="`/descs/${descName}/tests/${testId}/edit`"
          variant="subtle"
          color="neutral"
          icon="i-lucide-pencil"
        >
          Edit
        </UButton>
        <UButton
          v-if="isAuthor || test.status === 'published'"
          :to="`/descs/${descName}/tests/${testId}/take`"
          icon="i-lucide-play"
        >
          {{ isAuthor ? 'Preview' : 'Start test' }}
        </UButton>
        <UAlert
          v-else
          icon="i-lucide-lock"
          color="warning"
          variant="subtle"
          title="This test isn't published yet"
          description="Only the author can preview it right now."
        />
        <UButton
          v-if="auth.isLoggedIn"
          :to="`/descs/${descName}/tests/${testId}/results`"
          variant="ghost"
          color="neutral"
          icon="i-lucide-history"
        >
          My attempts
        </UButton>
      </div>
    </div>

    <p
      v-if="test.description"
      class="text-muted whitespace-pre-wrap"
    >
      {{ test.description }}
    </p>

    <div class="flex items-center gap-4 text-sm text-muted">
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-list-checks" />{{ test.questions_count }} questions
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-clock" />{{ durationLabel }}
      </span>
      <span class="flex items-center gap-1">
        <UIcon name="i-lucide-users" />{{ test.submissions_count }} submissions
      </span>
      <UButton
        size="sm"
        variant="ghost"
        :color="test.youLiked ? 'primary' : 'neutral'"
        icon="i-lucide-heart"
        :loading="liking"
        @click="toggleLike"
      >
        {{ test.likes_count }}
      </UButton>
    </div>

    <USeparator label="Discussion" />

    <div class="space-y-4">
      <div
        v-if="auth.isLoggedIn"
        class="flex gap-2"
      >
        <UTextarea
          v-model="newCommentBody"
          placeholder="Ask a question or share a tip..."
          class="flex-1"
          autoresize
        />
        <UButton @click="postComment">
          Post
        </UButton>
      </div>

      <TestCommentThread
        :comments="commentTree"
        :current-user-id="auth.user?.id"
        @reply="handleReply"
        @edit="handleEdit"
        @delete="handleDelete"
        @like="handleLike"
      />
      <p
        v-if="!commentTree.length"
        class="text-sm text-muted"
      >
        No comments yet.
      </p>
    </div>
  </UContainer>
</template>
