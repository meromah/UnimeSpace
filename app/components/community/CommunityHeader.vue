<script setup lang="ts">
// 1:1 port of BoardHeader.jsx / DescHeader.jsx: banner, avatar, name, Join,
// stats, collapsible "About", plus the menu with its delete/report modals.
const props = defineProps<{
  kind: 'board' | 'desc'
  community: (Board | Desc) & { author?: AuthorRef | null }
  subscribed: boolean
}>()

const emit = defineEmits<{ changed: [] }>()

const api = useApi()
const auth = useAuthStore()
const config = useRuntimeConfig()
const { show: showToast } = useAppToast()

const isBoard = computed(() => props.kind === 'board')
const prefix = computed(() => (isBoard.value ? 'b/' : 'd/'))
const base = computed(() => `/${isBoard.value ? 'boards' : 'descs'}/${props.community.name}`)
const bannerUrl = computed(() => (props.community.banner?.file_hash ? fileUrl(props.community.banner.file_hash, config.public.apiBase) : null))
const avatarGradient = computed(() => (isBoard.value ? undefined : 'bg-gradient-to-br from-purple-500 to-pink-600'))
const isOwner = computed(() => !!auth.user && auth.user.id === props.community.author?.id)

const membersCount = computed(() => props.community.subscribers_count ?? 0)
const itemsCount = computed(() => (isBoard.value ? (props.community as Board).posts_count : (props.community as Desc).tests_count) ?? 0)

// Local copy so the button flips straight away; the page re-fetches after.
const isSubscribed = ref(props.subscribed)
watch(() => props.subscribed, (v) => {
  isSubscribed.value = v
})
const pending = ref(false)

async function toggleSubscription() {
  if (!auth.isLoggedIn) return navigateTo('/login')
  if (isOwner.value) return
  pending.value = true
  try {
    await api(`${base.value}/subscribe`, { method: isSubscribed.value ? 'DELETE' : 'POST' })
    isSubscribed.value = !isSubscribed.value
    emit('changed')
  } catch (error) {
    showToast(apiErrorMessage(error), 'error')
  } finally {
    pending.value = false
  }
}

const expanded = ref(false)
const deleteOpen = ref(false)
const reportOpen = ref(false)

function deleteCommunity() {
  return api(base.value, { method: 'DELETE' })
}
function onDeleted() {
  setTimeout(() => navigateTo(isBoard.value ? '/boards' : '/descs'), 500)
}
</script>

<template>
  <div class="bg-white dark:bg-neutral-900 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-700 mb-6 overflow-hidden">
    <div class="flex flex-col">
      <!-- Cover -->
      <div class="relative h-20 sm:h-32">
        <img
          v-if="bannerUrl"
          :src="bannerUrl"
          :alt="isBoard ? 'Board banner' : 'Desc banner'"
          class="w-full h-full object-cover"
        >
        <div
          v-else
          class="absolute inset-0 bg-gradient-to-br opacity-100 transition-opacity flex items-center justify-center"
          :class="isBoard ? 'from-blue-500 via-blue-600 to-purple-600' : 'from-purple-500 via-purple-600 to-pink-600'"
        />
        <CommunityMenu
          :kind="kind"
          :community="community"
          class="pr-2 pt-2 z-50 top-2 right-2"
          @delete="deleteOpen = true"
          @report="reportOpen = true"
        />
      </div>

      <!-- Mobile (< sm) -->
      <div class="sm:hidden relative px-4">
        <div class="flex justify-between items-start -mt-8 mb-3">
          <div class="w-20 h-20 rounded-full overflow-hidden border-4 border-white bg-white dark:border-neutral-900 dark:bg-neutral-900">
            <CommunityAvatar
              :hash="community.avatar?.file_hash"
              :name="community.name"
              :alt="isBoard ? 'Board avatar' : 'Desc avatar'"
              :gradient-class="avatarGradient"
            />
          </div>
        </div>

        <h1 class="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-3">
          {{ prefix }}{{ community.name }}
        </h1>

        <div
          v-if="isBoard || !isOwner"
          class="flex w-full items-center justify-center rounded-lg border overflow-hidden"
          :class="[
            isSubscribed ? 'border-red-500 dark:border-neutral-100' : 'border-primary-blue dark:border-neutral-100',
            pending ? 'animate-pulse' : ''
          ]"
        >
          <button
            v-if="isSubscribed"
            type="button"
            class="w-full px-5 py-2.5 bg-white dark:bg-neutral-900 text-red-500 dark:text-neutral-100 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-red-500/10 dark:hover:bg-neutral-100 dark:hover:text-neutral-900 dark:hover:font-bold"
            :disabled="pending"
            @click="toggleSubscription"
          >
            <span>{{ isBoard ? 'Joined' : 'Unsubscribe' }}</span>
          </button>
          <button
            v-else
            type="button"
            class="w-full px-5 py-2.5 bg-white dark:bg-neutral-100 text-primary-blue dark:text-neutral-900 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-primary-blue/10 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 dark:hover:font-bold"
            :disabled="pending"
            @click="toggleSubscription"
          >
            <span>{{ isBoard ? 'Join' : 'Subscribe' }}</span>
          </button>
        </div>
      </div>

      <!-- Desktop (>= sm) -->
      <div class="hidden sm:block relative">
        <div class="absolute -top-14 left-2 right-2 flex items-end justify-between">
          <div class="flex items-end gap-4">
            <div class="w-28 h-28 rounded-full overflow-hidden border-4 border-white bg-white dark:bg-neutral-900 dark:border-neutral-900 group">
              <CommunityAvatar
                :hash="community.avatar?.file_hash"
                :name="community.name"
                :alt="isBoard ? 'Board avatar' : 'Desc avatar'"
                :gradient-class="avatarGradient"
                size-class="font-black text-3xl"
              />
            </div>
            <h1
              class="font-bold text-neutral-900 dark:text-neutral-100 whitespace-nowrap"
              :class="isBoard ? 'text-lg lg:text-xl' : 'text-xl lg:text-2xl'"
            >
              {{ prefix }}{{ community.name }}
            </h1>
          </div>
          <div
            v-if="!isOwner"
            class="flex w-fit items-center justify-center rounded-full border overflow-hidden"
            :class="[
              isSubscribed ? 'border-red-500 dark:border-neutral-100' : 'border-primary-blue dark:border-neutral-100',
              pending ? 'animate-pulse' : ''
            ]"
          >
            <button
              v-if="isSubscribed"
              type="button"
              class="px-5 py-2.5 bg-white dark:bg-neutral-900 text-red-500 dark:text-neutral-100 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-red-500/10 dark:hover:bg-neutral-100 dark:hover:text-neutral-900"
              :disabled="pending"
              @click="toggleSubscription"
            >
              <span>Joined</span>
            </button>
            <button
              v-else
              type="button"
              class="px-5 py-2.5 bg-white dark:bg-neutral-100 text-primary-blue dark:text-neutral-900 active:scale-95 transition-all duration-200 font-medium text-sm whitespace-nowrap cursor-pointer hover:bg-primary-blue/10 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
              :disabled="pending"
              @click="toggleSubscription"
            >
              <span>Join</span>
            </button>
          </div>
        </div>
        <div class="h-14" />
      </div>
    </div>

    <div class="p-6">
      <!-- Stats -->
      <div class="flex items-center gap-6 mb-4 pb-4 border-b border-neutral-200 dark:border-neutral-700">
        <div class="flex items-center gap-2 text-sm">
          <UIcon
            name="i-lucide-users"
            class="block size-6"
            :class="isBoard ? 'text-blue-600' : 'text-purple-600'"
          />
          <span class="text-neutral-700 dark:text-neutral-200 font-medium">
            {{ membersCount.toLocaleString() }}
          </span>
          <span class="text-neutral-500 dark:text-neutral-400 hidden sm:inline">
            <template v-if="isBoard">{{ membersCount === 1 ? 'member' : 'members' }}</template>
            <template v-else>{{ membersCount === 1 ? 'subscriber' : 'subscribers' }}</template>
          </span>
        </div>
        <div class="flex items-center gap-2 text-sm">
          <UIcon
            name="i-lucide-file-text"
            class="block size-6"
            :class="isBoard ? 'text-blue-600' : 'text-purple-600'"
          />
          <span class="text-neutral-700 dark:text-neutral-200 font-medium">
            {{ itemsCount.toLocaleString() }}
          </span>
          <span class="text-neutral-500 dark:text-neutral-400 hidden sm:inline">
            <template v-if="isBoard">{{ itemsCount === 1 ? 'post' : 'posts' }}</template>
            <template v-else>{{ itemsCount === 1 ? 'test' : 'tests' }}</template>
          </span>
        </div>
      </div>

      <!-- About -->
      <div>
        <button
          type="button"
          class="w-full flex items-center justify-between py-2 text-sm font-medium text-neutral-700 dark:text-neutral-100 hover:text-neutral-900 dark:hover:text-neutral-300 transition-colors group cursor-pointer"
          @click="expanded = !expanded"
        >
          <span>About this {{ kind }}</span>
          <UIcon
            name="i-lucide-chevron-down"
            class="block size-6 transition-transform duration-200 text-neutral-400"
            :class="[
              isBoard ? 'group-hover:text-blue-600' : 'dark:text-neutral-500 group-hover:text-purple-600',
              expanded ? 'rotate-180' : ''
            ]"
          />
        </button>

        <div
          class="transition-all duration-300 ease-in-out overflow-hidden"
          :class="expanded ? 'max-h-96 opacity-100 mt-3' : 'max-h-0 opacity-0'"
        >
          <div class="space-y-2 text-sm">
            <div>
              <span class="font-semibold text-neutral-900 dark:text-neutral-100">
                Description:
              </span>
              <MarkdownViewer :source="community.description || 'No description provided.'" />
            </div>
            <div
              v-if="community.author"
              class="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300"
            >
              <span class="font-semibold text-neutral-900 dark:text-neutral-100">
                Author:
              </span>
              <NuxtLink
                :to="`/users/${community.author.username}`"
                class="hover:underline cursor-pointer transition-colors"
                :class="isBoard ? 'hover:text-blue-600' : 'hover:text-purple-600'"
              >
                u/{{ community.author.username }}
              </NuxtLink>
            </div>
            <div class="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
              <span class="font-semibold text-neutral-900 dark:text-neutral-100">
                Created:
              </span>
              <RelativeTime :date="community.created_at" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <PostDeleteModal
      :open="deleteOpen"
      :confirm="deleteCommunity"
      :item-type="kind"
      @close="deleteOpen = false"
      @success="onDeleted"
    />
    <PostReportModal
      :open="reportOpen"
      :target-id="community.id"
      :item-type="kind"
      @close="reportOpen = false"
    />
  </div>
</template>
