<script setup lang="ts">
const route = useRoute()
const boardName = route.params.name as string
const postId = route.params.post as string

const postsApi = usePosts()
const commentsApi = useComments()
const auth = useAuthStore()
const toast = useToast()

const { data, refresh } = await useAsyncData(`post-${boardName}-${postId}`, () => postsApi.show(boardName, postId))
if (!data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found' })
}

useSeoMeta({
  title: () => data.value?.data.title,
  description: () => data.value?.data.body?.slice(0, 160) || `A post on ${boardName}`
})

const post = computed(() => data.value!.data)
const isAuthor = computed(() => auth.user?.id === post.value.author_id)

const breadcrumbItems = computed(() => [
  { label: 'Boards', to: '/boards', icon: 'i-lucide-message-square' },
  { label: boardName, to: `/boards/${boardName}` },
  { label: post.value.title }
])
const bodyHtml = computed(() => renderMarkdown(post.value.body))

const { data: commentsData, refresh: refreshComments } = await useAsyncData(
  `post-${boardName}-${postId}-comments`,
  () => commentsApi.listByPost(boardName, postId, { limit: 100 })
)
const commentTree = computed(() => nestComments(commentsData.value?.data ?? []))

async function toggleLike() {
  if (!auth.isLoggedIn) {
    toast.add({ title: 'Log in to like posts', color: 'warning' })
    return
  }
  try {
    await postsApi.toggleLike(boardName, postId)
    await refresh()
  } catch (error) {
    toast.add({ title: 'Could not like post', description: apiErrorMessage(error), color: 'error' })
  }
}

const deleting = ref(false)
async function deletePost() {
  deleting.value = true
  try {
    await postsApi.destroy(boardName, postId)
    toast.add({ title: 'Post deleted', color: 'success' })
    await navigateTo(`/boards/${boardName}`)
  } catch (error) {
    toast.add({ title: 'Could not delete post', description: apiErrorMessage(error), color: 'error' })
  } finally {
    deleting.value = false
  }
}

const posting = ref(false)
async function postComment(body: string) {
  posting.value = true
  try {
    await commentsApi.create(boardName, postId, { body })
    await refreshComments()
  } catch (error) {
    toast.add({ title: 'Could not post comment', description: apiErrorMessage(error), color: 'error' })
  } finally {
    posting.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-3xl space-y-6">
    <UBreadcrumb :items="breadcrumbItems" />

    <div class="flex items-start justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold">
          {{ post.title }}
        </h1>
        <div class="flex items-center gap-2 mt-2">
          <BlogAuthorChip
            :author="post.author"
            :date="post.created_at"
          />
          <UBadge
            variant="subtle"
            color="neutral"
            size="sm"
          >
            {{ boardName }}
          </UBadge>
        </div>
      </div>
      <div
        v-if="isAuthor"
        class="flex gap-2 shrink-0"
      >
        <UButton
          :to="`/boards/${boardName}/posts/${postId}/edit`"
          variant="ghost"
          color="neutral"
          icon="i-lucide-pencil"
          size="sm"
        />
        <UButton
          variant="ghost"
          color="error"
          icon="i-lucide-trash-2"
          size="sm"
          :loading="deleting"
          @click="deletePost"
        />
      </div>
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -->
    <div
      v-if="post.body"
      class="prose dark:prose-invert max-w-none"
      v-html="bodyHtml"
    />

    <div
      v-if="post.files?.length"
      class="flex flex-wrap gap-2"
    >
      <a
        v-for="file in post.files"
        :key="file.hash"
        :href="fileUrl(file.hash, useRuntimeConfig().public.apiBase) ?? undefined"
        target="_blank"
        rel="noopener"
        class="block"
      >
        <img
          v-if="file.mimetype.startsWith('image/')"
          :src="fileUrl(file.hash, useRuntimeConfig().public.apiBase) ?? undefined"
          :alt="file.filename"
          class="max-h-64 rounded-lg border border-default"
        >
        <UBadge
          v-else
          variant="subtle"
          icon="i-lucide-paperclip"
        >
          {{ file.filename }}
        </UBadge>
      </a>
    </div>

    <div class="flex items-center gap-2">
      <BlogLikeButton
        :liked="!!post.youLiked"
        :count="post.likes_count"
        @toggle="toggleLike"
      />
      <span class="text-sm text-muted flex items-center gap-1">
        <UIcon name="i-lucide-message-circle" />{{ post.comments_count }} comments
      </span>
    </div>

    <USeparator />

    <div class="space-y-4">
      <h2 class="font-semibold">
        Comments
      </h2>

      <BlogCommentForm
        v-if="auth.isLoggedIn"
        submit-label="Comment"
        @submit="postComment"
      />
      <UAlert
        v-else
        icon="i-lucide-lock"
        title="Log in to join the discussion"
      >
        <template #description>
          <ULink :to="`/login?redirect=${route.fullPath}`">
            Log in
          </ULink> or
          <ULink to="/register">
            sign up
          </ULink> to comment.
        </template>
      </UAlert>

      <BlogCommentThread
        v-if="commentTree.length"
        :comments="commentTree"
        :board-name="boardName"
        :post-id="postId"
        @refresh="refreshComments"
      />
      <p
        v-else
        class="text-sm text-muted"
      >
        No comments yet.
      </p>
    </div>
  </UContainer>
</template>
