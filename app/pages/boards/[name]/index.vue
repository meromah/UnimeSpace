<script setup lang="ts">
const route = useRoute()
const boardName = route.params.name as string

const boards = useBoards()
const posts = usePosts()
const auth = useAuthStore()
const toast = useToast()
const config = useRuntimeConfig()

const { data, refresh: refreshBoard } = await useAsyncData(`board-${boardName}`, () => boards.show(boardName))

if (!data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Board not found' })
}

useSeoMeta({
  title: () => data.value?.data.name,
  description: () => data.value?.data.description || `Posts on the ${boardName} board.`
})

const board = computed(() => data.value!.data)
const isAuthor = computed(() => auth.user?.id === board.value.author_id)
const subscribed = ref(false)
watchEffect(() => { subscribed.value = !!data.value?.subscribed })

const bannerUrl = computed(() => board.value.banner?.file_hash ? fileUrl(board.value.banner.file_hash, config.public.apiBase) : null)
const avatarUrl = computed(() => board.value.avatar?.file_hash ? fileUrl(board.value.avatar.file_hash, config.public.apiBase) : undefined)

const sort = ref<'latest' | 'popular'>('latest')
const page = ref(1)
const { data: postsData, status: postsStatus } = await useAsyncData(
  () => `board-${boardName}-posts-${sort.value}-${page.value}`,
  () => posts.listByBoard(boardName, { [sort.value]: true, page: page.value, limit: 20 }),
  { watch: [sort, page] }
)
const likedSet = computed(() => new Set(postsData.value?.liked ?? []))

const subscribing = ref(false)
async function toggleSubscribe() {
  if (!auth.isLoggedIn) {
    await navigateTo(`/login?redirect=/boards/${boardName}`)
    return
  }
  subscribing.value = true
  try {
    if (subscribed.value) {
      await boards.unsubscribe(boardName)
    } else {
      await boards.subscribe(boardName)
    }
    subscribed.value = !subscribed.value
  } catch (error) {
    toast.add({ title: 'Could not update subscription', description: apiErrorMessage(error), color: 'error' })
  } finally {
    subscribing.value = false
  }
}

const deleting = ref(false)
async function deleteBoard() {
  deleting.value = true
  try {
    await boards.destroy(boardName)
    toast.add({ title: 'Board deleted', color: 'success' })
    await navigateTo('/boards')
  } catch (error) {
    toast.add({ title: 'Could not delete board', description: apiErrorMessage(error), color: 'error' })
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <UContainer class="py-4 space-y-6">
      <UButton
        to="/boards"
        variant="link"
        color="neutral"
        size="sm"
        icon="i-lucide-arrow-left"
        class="p-0"
      >
        All boards
      </UButton>

      <div class="rounded-xl border border-default shadow-sm overflow-hidden bg-default">
        <div
          class="h-32 sm:h-44 bg-cover bg-center"
          :class="!bannerUrl && 'bg-gradient-to-br from-indigo-400 via-indigo-500 to-indigo-700'"
          :style="bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : {}"
        />

        <div class="p-4 sm:p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-end gap-4 -mt-14 sm:-mt-16">
            <UAvatar
              :src="avatarUrl"
              :alt="board.name"
              size="3xl"
              class="ring-4 ring-default bg-default"
            />
            <div class="flex-1 min-w-0">
              <h1 class="text-2xl font-bold">
                {{ board.name }}
              </h1>
              <p class="text-muted text-sm">
                {{ board.posts_count }} posts · {{ board.subscribers_count }} subscribers
              </p>
            </div>
            <div class="flex gap-2">
              <template v-if="isAuthor">
                <UButton
                  :to="`/boards/${board.name}/edit`"
                  variant="subtle"
                  color="neutral"
                  icon="i-lucide-pencil"
                >
                  Edit
                </UButton>
                <UButton
                  variant="subtle"
                  color="error"
                  icon="i-lucide-trash-2"
                  :loading="deleting"
                  @click="deleteBoard"
                >
                  Delete
                </UButton>
              </template>
              <UButton
                v-else
                :color="subscribed ? 'neutral' : 'primary'"
                :variant="subscribed ? 'subtle' : 'solid'"
                :loading="subscribing"
                @click="toggleSubscribe"
              >
                {{ subscribed ? 'Subscribed' : 'Subscribe' }}
              </UButton>
            </div>
          </div>

          <p
            v-if="board.description"
            class="text-sm whitespace-pre-line"
          >
            {{ board.description }}
          </p>
        </div>
      </div>

      <div class="flex items-center justify-between">
        <UTabs
          v-model="sort"
          :items="[{ label: 'Latest', value: 'latest' }, { label: 'Popular', value: 'popular' }]"
          class="w-fit"
        />
        <UButton
          :to="auth.isLoggedIn ? `/boards/${board.name}/posts/create` : `/login?redirect=/boards/${board.name}/posts/create`"
          icon="i-lucide-plus"
        >
          New post
        </UButton>
      </div>

      <div
        v-if="postsStatus === 'pending'"
        class="grid gap-4"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-28"
        />
      </div>
      <div
        v-else-if="postsData?.data?.length"
        class="grid gap-4"
      >
        <BlogPostCard
          v-for="post in postsData.data"
          :key="post.id"
          :post="{ ...post, youLiked: likedSet.has(post.id) }"
          :board-name="board.name"
        />
      </div>
      <UAlert
        v-else
        icon="i-lucide-info"
        title="No posts yet"
        description="Be the first to post in this board."
      />
    </UContainer>
  </div>
</template>
