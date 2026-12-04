<script setup lang="ts">
// 1:1 port of PostCard.jsx from the original React app (images, files, menu
// and modals are their own components). Posts and tests share the card.
const props = withDefaults(defineProps<{
  item: Post | Test
  itemType: 'post' | 'test'
  isLiked?: boolean
  isFirst?: boolean
  isLast?: boolean
}>(), {
  isLiked: false,
  isFirst: false,
  isLast: false
})

const emit = defineEmits<{ deleted: [id: number] }>()

const api = useApi()
const auth = useAuthStore()
const { show: showToast } = useAppToast()

// After an in-place edit the card shows the re-fetched item.
const fresh = ref<Post | Test | null>(null)
const data = computed(() => fresh.value ?? props.item)

const isPost = computed(() => props.itemType === 'post')
const post = computed(() => data.value as Post)
const test = computed(() => data.value as Test)

const communityName = computed(() => (isPost.value ? post.value.board?.name : test.value.desc?.name) ?? '')
const communityLabel = computed(() => `${isPost.value ? 'b/' : 'd/'}${communityName.value}`)
const communityHref = computed(() => `/${isPost.value ? 'boards' : 'descs'}/${communityName.value}`)
const itemHref = computed(() => `${communityHref.value}/${isPost.value ? 'posts' : 'tests'}/${data.value.id}`)

// --- like -------------------------------------------------------------
const liked = ref(props.isLiked)
const likesCount = ref(data.value.likes_count)
const likeLoading = ref(false)
watch(() => props.isLiked, (v) => {
  liked.value = v
})

async function toggleLike() {
  if (!auth.isLoggedIn) return navigateTo('/login')
  if (likeLoading.value) return
  likeLoading.value = true
  liked.value = !liked.value
  try {
    const res = await api<{ toggle: boolean }>(`${itemHref.value}/likes`, { method: 'POST' })
    likesCount.value += res.toggle ? 1 : -1
    liked.value = res.toggle
  } catch (error) {
    liked.value = !liked.value
    showToast(apiErrorMessage(error), 'error')
  } finally {
    likeLoading.value = false
  }
}

// --- modals (PostMenu, ShareModal, EditPostModal, ReportModal, DeletePostModal)
const shareOpen = ref(false)
const editOpen = ref(false)
const reportOpen = ref(false)
const deleteOpen = ref(false)
const shareUrl = computed(() => (import.meta.client ? `${window.location.origin}${itemHref.value}` : itemHref.value))

function deleteItem() {
  return api(itemHref.value, { method: 'DELETE' })
}

async function onEdited() {
  try {
    const res = await api<{ data: Post | Test }>(itemHref.value)
    fresh.value = res.data
  } catch {
    // keep showing the old version
  }
}

// --- post body: markdown clamped to 10 lines + "Read More" ------------
const MAX_LINES = 10
const bodyHtml = computed(() => (isPost.value ? renderMarkdown(post.value.body) : ''))
const bodyRef = useTemplateRef('bodyRef')
const isOverflowing = ref(false)
function measure() {
  const el = bodyRef.value
  if (!el) return
  const lineHeight = Number.parseInt(getComputedStyle(el).lineHeight) || 20
  isOverflowing.value = el.scrollHeight > lineHeight * MAX_LINES
}
onMounted(measure)
watch(bodyHtml, () => nextTick(measure))

// --- attachments ------------------------------------------------------
const images = computed(() => (isPost.value ? (post.value.files ?? []) : []).filter(f => f?.mimetype?.startsWith('image/')))
const files = computed(() => (isPost.value ? (post.value.files ?? []) : []).filter(f => f?.mimetype && !f.mimetype.startsWith('image/')))

// API duration is in seconds; the React app printed it raw as "N min".
const durationMinutes = computed(() => (test.value.duration ? Math.round(test.value.duration / 60) : null))
</script>

<template>
  <section
    class="block bg-white dark:bg-neutral-900 border-x border-b border-neutral-200 dark:border-neutral-700"
    :class="isFirst ? 'rounded-t-lg border-t' : isLast ? 'rounded-b-lg' : ''"
  >
    <!-- Header -->
    <header class="relative flex items-start justify-between p-4">
      <div class="flex items-start gap-3">
        <NuxtLink
          :to="item.author ? `/users/${item.author.username}` : undefined"
          class="w-10 h-10 rounded-full overflow-hidden shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 cursor-pointer"
        >
          <UserAvatar
            :hash="item.author?.avatar?.file_hash"
            :alt="`${item.author?.username}'s profile picture`"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </NuxtLink>

        <div class="max-w-52 sm:max-w-full flex flex-col gap-0.5">
          <NuxtLink
            :to="communityHref"
            class="w-full text-primary-blue text-base text-start cursor-pointer hover:underline truncate focus:outline-none dark:text-neutral-200 dark:font-semibold"
          >
            {{ communityLabel }}
          </NuxtLink>
          <p class="text-xs text-neutral-600 dark:text-neutral-400 flex items-center gap-1">
            <NuxtLink
              v-if="item.author"
              :to="`/users/${item.author.username}`"
              class="cursor-pointer hover:underline focus:outline-none"
            >
              u/{{ item.author.username }}
            </NuxtLink>
            <span
              v-else
              class="dark:text-neutral-400"
            >[deleted]</span>
            <RelativeTime
              :date="item.created_at"
              class="text-neutral-500 dark:text-neutral-400"
            />
          </p>
        </div>
      </div>

      <!-- Post menu -->
      <div class="absolute top-0 right-0">
        <PostMenu
          :item="data"
          :item-type="itemType"
          @edit="editOpen = true"
          @delete="deleteOpen = true"
          @report="reportOpen = true"
        />
      </div>
    </header>

    <!-- Content: test -->
    <div
      v-if="!isPost"
      class="relative flex flex-col gap-2 p-4 hover:bg-primary-bg dark:hover:bg-neutral-800 transition-colors duration-200 cursor-pointer"
    >
      <div>
        <!-- A real link (works before JS loads, crawlable, Ctrl+click), stretched
             over the whole area so the card stays clickable like React's. -->
        <h4 class="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-2 line-clamp-2">
          <NuxtLink
            :to="itemHref"
            class="after:absolute after:inset-0 focus:outline-none focus-visible:underline"
          >{{ test.title }}</NuxtLink>
        </h4>
        <p class="text-neutral-600 dark:text-neutral-400 text-sm mb-4 line-clamp-3">
          {{ test.description }}
        </p>
        <div class="flex flex-wrap gap-3 text-sm text-neutral-500 dark:text-neutral-400">
          <div class="flex items-center gap-1">
            <UIcon
              name="i-lucide-file-question"
              class="w-4 h-4"
            />
            <span>{{ test.questions_count }} questions</span>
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
          <div
            v-if="test.submissions_count !== undefined"
            class="flex items-center gap-1"
          >
            <UIcon
              name="i-lucide-circle-check"
              class="w-4 h-4"
            />
            <span>{{ test.submissions_count }} {{ test.submissions_count === 1 ? 'submission' : 'submissions' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Content: post -->
    <div
      v-else
      class="relative flex flex-col gap-2 p-4 hover:bg-primary-bg dark:hover:bg-neutral-800 transition-colors duration-200 cursor-pointer"
    >
      <div>
        <!-- A real link (works before JS loads, crawlable, Ctrl+click), stretched
             over the whole area so the card stays clickable like React's. -->
        <h2 class="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-3 pb-3 border-b border-neutral-200 dark:border-neutral-700">
          <NuxtLink
            :to="itemHref"
            class="after:absolute after:inset-0 focus:outline-none focus-visible:underline"
          >{{ post.title }}</NuxtLink>
        </h2>
        <div>
          <!-- eslint-disable vue/no-v-html -- sanitized by renderMarkdown (DOMPurify) -->
          <div
            ref="bodyRef"
            class="postcard-md overflow-hidden"
            :style="{ display: '-webkit-box', WebkitLineClamp: MAX_LINES, WebkitBoxOrient: 'vertical' }"
            v-html="bodyHtml"
          />
          <!-- eslint-enable vue/no-v-html -->
          <button
            v-if="isOverflowing"
            type="button"
            class="relative z-10 mt-2 text-sm font-medium text-primary-blue dark:text-blue-400 hover:text-primary-blue/90 dark:hover:text-blue-500 focus:outline-none transition-colors cursor-pointer"
            @click.stop="navigateTo(itemHref)"
          >
            Read More
          </button>
        </div>
      </div>

      <!-- above the stretched link: these open the gallery / download -->
      <FeedPostImages
        v-if="images.length"
        class="relative z-10"
        :images="images"
      />
      <FeedPostFiles
        v-if="files.length"
        class="relative z-10"
        :files="files"
      />
    </div>

    <!-- Actions -->
    <footer class="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:gap-0 justify-between p-4">
      <div class="flex items-center gap-4 text-neutral-600 dark:text-neutral-200 text-sm">
        <NuxtLink
          :to="itemHref"
          class="flex items-center gap-2 hover:text-neutral-900 dark:hover:text-neutral-100 p-2 -m-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/40 cursor-pointer"
          title="Comments"
          :aria-label="`${item.comments_count} comments`"
        >
          <UIcon
            name="i-lucide-message-circle"
            class="size-[18px]"
          /> {{ item.comments_count }}
        </NuxtLink>

        <button
          type="button"
          class="flex items-center gap-2 hover:text-neutral-900 dark:hover:text-neutral-100 p-2 -m-2 rounded transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/40 cursor-pointer"
          :class="{ 'animate-pulse': likeLoading }"
          :aria-label="`${likesCount} likes. ${liked ? 'Unlike' : 'Like'} this item`"
          :title="liked ? 'Unlike' : 'Like'"
          @click="toggleLike"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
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
          class="flex items-center gap-2 hover:text-neutral-900 dark:hover:text-neutral-100 p-2 -m-2 rounded transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/40"
          title="Share"
          @click.stop="shareOpen = true"
        >
          <UIcon
            name="i-lucide-share-2"
            class="size-[18px]"
          />
        </button>
      </div>

      <NuxtLink
        v-if="!isPost"
        :to="`${itemHref}/take`"
        class="rounded bg-primary-blue text-white text-sm hover:bg-primary-blue/90 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:bg-neutral-100 dark:text-neutral-900 font-medium cursor-pointer dark:hover:bg-neutral-900 dark:hover:text-neutral-100 px-6 py-2 flex items-center gap-2 justify-center border border-primary-blue dark:border-neutral-100"
      >
        <UIcon
          name="i-lucide-play"
          class="w-4 h-4"
        />
        <span> Start Test</span>
      </NuxtLink>
    </footer>

    <PostShareModal
      :open="shareOpen"
      :url="shareUrl"
      :title="data.title"
      @close="shareOpen = false"
    />
    <PostEditPostModal
      :open="editOpen"
      :item="data"
      :community="communityName"
      :item-type="itemType"
      @close="editOpen = false"
      @saved="onEdited"
    />
    <PostReportModal
      :open="reportOpen"
      :target-id="data.id"
      :item-type="itemType"
      @close="reportOpen = false"
    />
    <PostDeleteModal
      :open="deleteOpen"
      :confirm="deleteItem"
      item-type="post"
      @close="deleteOpen = false"
      @success="emit('deleted', data.id)"
    />
  </section>
</template>
