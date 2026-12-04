<script setup lang="ts">
// 1:1 port of CommunityMembers.jsx (+ MemberCard, MemberMenu, BlockUserModal):
// the author's member list, 50 per page (?page=), block / unblock per member.
// The member cards and menu had no dark-mode classes in React; kept as is.
const props = defineProps<{
  kind: 'board' | 'desc'
  name: string
}>()

const api = useApi()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const plural = computed(() => (props.kind === 'board' ? 'boards' : 'descs'))
const base = computed(() => `/${plural.value}/${props.name}`)

const page = computed(() => Math.max(1, Number(route.query.page) || 1))
const limit = computed(() => {
  const n = Number(route.query.limit)
  return n > 0 ? n : 50
})

interface Member {
  id: number
  name: string
  username: string
}

// Independent requests: run them at the same time (the server render waits for the slower one).
const [
  { data: membersData, error: membersError, status: membersStatus },
  { data: communityData, error: communityError, status: communityStatus }
] = await Promise.all([useAsyncData(
  () => `community-members-${props.kind}-${props.name}-${page.value}-${limit.value}`,
  // React's desc version called /desc/{desc}/subscribers, which 404s.
  () => api<{ data: Member[], restricted?: number[] }>(`${base.value}/subscribers`, { query: { page: page.value, limit: limit.value } }),
  { watch: [page, limit] }
), useAsyncData(
  `community-${props.kind}-${props.name}`,
  () => api<{ data: Board | Desc }>(base.value)
)])

useSeoMeta({ title: 'Members' })

const members = computed(() => membersData.value?.data ?? [])
const blocked = ref(new Set<number>())
watch(membersData, (v) => {
  blocked.value = new Set(v?.restricted ?? [])
}, { immediate: true })

const totalMembers = computed(() => Number(communityData.value?.data?.subscribers_count) || 0)
const totalPage = computed(() => Math.ceil(totalMembers.value / limit.value))
const isLoading = computed(() => (membersStatus.value === 'pending' && !membersData.value) || (communityStatus.value === 'pending' && !communityData.value))
const failure = computed(() => communityError.value || membersError.value)
const failureStatus = computed(() => (failure.value as { statusCode?: number } | null)?.statusCode)

function goToPage(p: number) {
  router.replace({ query: { ...route.query, page: String(p), limit: String(limit.value) } })
}

// --- block / unblock ----------------------------------------------------
const selected = ref<Member | null>(null)
const modalOpen = ref(false)
const processing = ref(false)
const openMenuId = ref<number | null>(null)
const menuRoot = useTemplateRef('menuRoot')
onClickOutside(menuRoot, () => {
  openMenuId.value = null
})
onKeyStroke('Escape', () => {
  openMenuId.value = null
})

function onBlockAction(member: Member) {
  openMenuId.value = null
  selected.value = member
  if (blocked.value.has(member.id)) {
    confirmBlock(member)
    return
  }
  modalOpen.value = true
}

async function confirmBlock(member: Member) {
  processing.value = true
  try {
    await api(`${base.value}/users/${member.id}/restrict`, { method: 'POST' })
    const next = new Set(blocked.value)
    if (next.has(member.id)) next.delete(member.id)
    else next.add(member.id)
    blocked.value = next
    modalOpen.value = false
    selected.value = null
  } catch (error) {
    console.error('Failed to set read-only:', error)
  } finally {
    processing.value = false
  }
}

function closeModal() {
  if (processing.value) return
  modalOpen.value = false
  selected.value = null
}
useModalBehavior(() => modalOpen.value, closeModal, () => !processing.value)
</script>

<template>
  <AppNotFound v-if="failureStatus === 404 || failureStatus === 403" />
  <AppErrorDisplay
    v-else-if="failure"
    :error="failure"
  />
  <div
    v-else
    class="min-h-screen bg-primary-bg dark:bg-neutral-950"
  >
    <div
      v-if="isLoading"
      class="max-w-4xl mx-auto px-4 py-8 min-h-screen flex flex-col animate-pulse"
    >
      <div class="mb-6 shrink-0">
        <div class="h-8 w-1/3 bg-neutral-200 dark:bg-neutral-700 rounded mb-2" />
        <div class="h-4 w-1/5 bg-neutral-200 dark:bg-neutral-700 rounded" />
      </div>
      <div class="flex-1 overflow-y-auto space-y-3">
        <div
          v-for="i in 5"
          :key="i"
          class="rounded-lg border border-neutral-200 dark:border-neutral-700 p-4 bg-white dark:bg-neutral-900 flex flex-col gap-2"
        >
          <div class="h-4 w-2/5 bg-neutral-200 dark:bg-neutral-700 rounded" />
          <div class="h-3 w-1/3 bg-neutral-200 dark:bg-neutral-700 rounded" />
        </div>
      </div>
    </div>

    <div
      v-else
      class="max-w-4xl mx-auto px-4 py-8 min-h-screen flex flex-col"
    >
      <div class="mb-6 shrink-0">
        <h1 class="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Members
        </h1>
        <p class="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          {{ totalMembers || 0 }} total member{{ totalMembers > 1 ? 's' : '' }}
        </p>
      </div>

      <div class="flex-1 overflow-y-auto">
        <div
          v-if="members.length"
          ref="menuRoot"
          class="space-y-3"
        >
          <!-- MemberCard -->
          <div
            v-for="member in members"
            :key="member.id"
            class="group rounded-lg border p-4 transition-all"
            :class="blocked.has(member.id) ? 'border-red-500 bg-red-50' : 'bg-white border-gray-200'"
          >
            <div class="flex items-center justify-between gap-4">
              <NuxtLink
                :to="`/users/${member.username}`"
                class="flex-1 min-w-0 hover:opacity-80 transition-opacity"
              >
                <p
                  class="text-sm font-semibold truncate"
                  :class="blocked.has(member.id) ? 'text-red-500' : 'text-gray-900'"
                >
                  {{ member.name }}
                </p>
                <p
                  class="text-xs truncate"
                  :class="blocked.has(member.id) ? 'text-red-400' : 'text-gray-600'"
                >
                  u/{{ member.username }}
                </p>
              </NuxtLink>

              <!-- MemberMenu -->
              <div :class="auth.user?.username === member.username ? 'hidden' : 'block'">
                <div class="relative">
                  <button
                    type="button"
                    class="p-2 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-all focus:outline-none focus:bg-gray-100"
                    aria-label="Member options"
                    :aria-expanded="openMenuId === member.id"
                    @click.prevent.stop="openMenuId = openMenuId === member.id ? null : member.id"
                  >
                    <UIcon
                      name="i-lucide-more-vertical"
                      class="block w-4 h-4"
                    />
                  </button>
                  <div
                    v-if="openMenuId === member.id"
                    class="absolute right-0 top-full mt-1 bg-white rounded-md shadow-lg border border-gray-200 z-50 min-w-[140px] overflow-hidden"
                    @click.stop
                  >
                    <button
                      v-if="blocked.has(member.id)"
                      type="button"
                      class="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      @click.prevent.stop="onBlockAction(member)"
                    >
                      Unblock user
                    </button>
                    <button
                      v-else
                      type="button"
                      class="w-full text-left px-3 py-2 text-sm font-semibold text-red-600 hover:bg-gray-50 transition-colors"
                      @click.prevent.stop="onBlockAction(member)"
                    >
                      Block user
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          v-else
          class="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 p-12 text-center h-full flex items-center justify-center"
        >
          <p class="text-neutral-500 dark:text-neutral-400 text-sm">
            No members yet
          </p>
        </div>
      </div>

      <div
        v-if="totalPage > 1"
        class="mt-6 flex items-center justify-between shrink-0"
      >
        <button
          type="button"
          :disabled="page === 1"
          class="px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
          @click="page > 1 && goToPage(page - 1)"
        >
          Previous
        </button>
        <span class="text-sm text-neutral-600 dark:text-neutral-400">
          Page {{ page }} of {{ totalPage }}
        </span>
        <button
          type="button"
          :disabled="page === totalPage"
          class="px-4 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
          @click="page < totalPage && goToPage(page + 1)"
        >
          Next
        </button>
      </div>
    </div>

    <!-- BlockUserModal -->
    <Teleport to="body">
      <div
        v-if="modalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/10 dark:bg-black/50 backdrop-blur-sm cursor-default"
        @click.stop="closeModal"
      >
        <div
          class="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full mx-4 relative"
          @click.stop
        >
          <button
            type="button"
            :disabled="processing"
            class="absolute top-4 right-4 text-gray-400 dark:text-neutral-400 hover:text-gray-600 dark:hover:text-neutral-200 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-neutral-600 rounded-full p-1 cursor-pointer disabled:opacity-50"
            aria-label="Close modal"
            @click="closeModal"
          >
            <UIcon
              name="i-lucide-x"
              class="block w-5 h-5"
            />
          </button>
          <div class="p-6">
            <div class="mb-4">
              <h2 class="text-xl font-bold text-red-500 dark:text-red-400">
                Block user
              </h2>
              <p class="text-sm text-gray-500 dark:text-neutral-400 mt-2">
                Blocking <strong class="text-gray-700 dark:text-neutral-200">allows users to view</strong> content but prevents them from other
                community actions. Do you want to continue?
              </p>
              <p
                v-if="selected"
                class="text-sm text-gray-700 dark:text-neutral-200 mt-3 font-medium"
              >
                User: <span class="text-gray-900 dark:text-neutral-100">u/{{ selected.username }}</span>
              </p>
            </div>
            <div class="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-neutral-700">
              <button
                type="button"
                :disabled="processing"
                class="px-4 py-2 text-gray-700 dark:text-neutral-200 hover:text-gray-900 dark:hover:text-neutral-100 font-medium transition-colors disabled:opacity-50 cursor-pointer"
                @click="closeModal"
              >
                Cancel
              </button>
              <button
                type="button"
                :disabled="processing"
                class="px-6 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-500 dark:hover:bg-red-800 disabled:bg-gray-300 dark:disabled:bg-neutral-700 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
                @click.prevent.stop="selected && confirmBlock(selected)"
              >
                {{ processing ? 'Processing...' : 'Confirm' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
