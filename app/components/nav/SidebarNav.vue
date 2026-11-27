<script setup lang="ts">
const auth = useAuthStore()
const api = useApi()
const config = useRuntimeConfig()
const boards = useBoards()
const route = useRoute()

const createOpen = ref(false)
const joinedOpen = ref(true)

const { data: myBoards } = await useAsyncData(
  'sidebar-my-boards',
  () => (auth.isLoggedIn ? boards.mySubscriptions() : Promise.resolve(null)),
  { watch: [() => auth.isLoggedIn] }
)
const { data: myDescs } = await useAsyncData(
  'sidebar-my-descs',
  () => (auth.isLoggedIn ? api<{ data: Desc[] }>('/me/desc-subscriptions') : Promise.resolve(null)),
  { watch: [() => auth.isLoggedIn] }
)

const avatarUrl = computed(() =>
  auth.user?.avatar?.file_hash ? fileUrl(auth.user.avatar.file_hash, config.public.apiBase) : undefined
)

const userMenuItems = computed(() => [
  [{ label: auth.user?.email ?? '', type: 'label' as const }],
  [
    { label: 'Edit profile', icon: 'i-lucide-settings', to: '/me' },
    { label: 'My profile', icon: 'i-lucide-user', to: `/users/${auth.user?.username}` }
  ],
  [{ label: 'Log out', icon: 'i-lucide-log-out', onSelect: () => handleLogout() }]
])

async function handleLogout() {
  await auth.logout()
  await navigateTo('/')
}

function isActive(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <div class="flex flex-col h-full">
    <NuxtLink
      to="/"
      class="flex items-center gap-2 px-4 py-4 border-b border-default shrink-0"
    >
      <UIcon
        name="i-lucide-braces"
        class="size-6 text-primary shrink-0"
      />
      <span class="font-serif text-lg font-semibold text-highlighted">Unime Space</span>
    </NuxtLink>

    <div class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      <template v-if="auth.isLoggedIn">
        <button
          class="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg hover:bg-elevated transition-colors"
          @click="createOpen = !createOpen"
        >
          <span class="flex-1 text-left">Create new</span>
          <UIcon
            name="i-lucide-chevron-down"
            class="size-4 transition-transform"
            :class="{ 'rotate-180': createOpen }"
          />
        </button>
        <div
          v-if="createOpen"
          class="pl-2 space-y-0.5 pb-2"
        >
          <NuxtLink
            to="/boards/create"
            class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors text-muted hover:text-default"
          >
            <UIcon
              name="i-lucide-message-square"
              class="size-4"
            /> Board
          </NuxtLink>
          <NuxtLink
            to="/descs/create"
            class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors text-muted hover:text-default"
          >
            <UIcon
              name="i-lucide-code-2"
              class="size-4"
            /> Test category
          </NuxtLink>
          <NuxtLink
            to="/descs/my"
            class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors text-muted hover:text-default"
          >
            <UIcon
              name="i-lucide-layers"
              class="size-4"
            /> My tests &amp; drafts
          </NuxtLink>
        </div>

        <USeparator class="my-2" />

        <button
          class="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg hover:bg-elevated transition-colors"
          @click="joinedOpen = !joinedOpen"
        >
          <span class="flex-1 text-left">Joined communities</span>
          <UIcon
            name="i-lucide-chevron-down"
            class="size-4 transition-transform"
            :class="{ 'rotate-180': joinedOpen }"
          />
        </button>
        <div
          v-if="joinedOpen"
          class="pl-2 space-y-0.5 pb-2 max-h-56 overflow-y-auto"
        >
          <p
            v-if="!myBoards?.data?.length && !myDescs?.data?.length"
            class="px-3 py-1.5 text-xs text-muted"
          >
            You haven't joined any boards or tests yet.
          </p>
          <NuxtLink
            v-for="b in myBoards?.data"
            :key="`b-${b.id}`"
            :to="`/boards/${b.name}`"
            class="flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg hover:bg-elevated transition-colors truncate"
          >
            <UIcon
              name="i-lucide-message-square"
              class="size-3.5 text-muted shrink-0"
            />
            <span class="truncate">{{ b.name }}</span>
          </NuxtLink>
          <NuxtLink
            v-for="d in myDescs?.data"
            :key="`d-${d.id}`"
            :to="`/descs/${d.name}`"
            class="flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg hover:bg-elevated transition-colors truncate"
          >
            <UIcon
              name="i-lucide-code-2"
              class="size-3.5 text-muted shrink-0"
            />
            <span class="truncate">{{ d.name }}</span>
          </NuxtLink>
        </div>

        <USeparator class="my-2" />
      </template>

      <NuxtLink
        to="/boards"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors"
        :class="{ 'bg-elevated text-primary font-medium': isActive('/boards') }"
      >
        <UIcon
          name="i-lucide-grid-3x3"
          class="size-4"
        /> All boards
      </NuxtLink>
      <NuxtLink
        to="/descs"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors"
        :class="{ 'bg-elevated text-primary font-medium': isActive('/descs') }"
      >
        <UIcon
          name="i-lucide-book"
          class="size-4"
        /> All tests
      </NuxtLink>
      <NuxtLink
        to="/announcements"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors"
        :class="{ 'bg-elevated text-primary font-medium': isActive('/announcements') }"
      >
        <UIcon
          name="i-lucide-megaphone"
          class="size-4"
        /> Announcements
      </NuxtLink>

      <USeparator class="my-2" />

      <NuxtLink
        to="/contact"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors text-muted"
      >
        <UIcon
          name="i-lucide-mail"
          class="size-4"
        /> Contact us
      </NuxtLink>
      <NuxtLink
        to="/terms"
        class="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-elevated transition-colors text-muted"
      >
        <UIcon
          name="i-lucide-file-text"
          class="size-4"
        /> Terms
      </NuxtLink>
    </div>

    <div class="shrink-0 border-t border-default p-2">
      <UDropdownMenu
        v-if="auth.isLoggedIn"
        :items="userMenuItems"
        :content="{ side: 'top', align: 'start' }"
        class="w-full"
      >
        <button class="w-full flex items-center gap-3 px-2 py-2.5 rounded-lg hover:bg-elevated transition-colors">
          <UAvatar
            :src="avatarUrl"
            :alt="auth.user?.name"
            size="sm"
          />
          <div class="flex-1 min-w-0 text-left">
            <p class="text-sm font-medium text-highlighted truncate">
              {{ auth.user?.name }}
            </p>
            <p class="text-xs text-muted truncate">
              @{{ auth.user?.username }}
            </p>
          </div>
          <UColorModeButton
            size="xs"
            @click.stop
          />
        </button>
      </UDropdownMenu>
      <div
        v-else
        class="flex flex-col gap-2 p-2"
      >
        <UButton
          to="/login"
          block
          color="neutral"
          variant="subtle"
        >
          Log in
        </UButton>
        <UButton
          to="/register"
          block
        >
          Sign up
        </UButton>
        <div class="flex justify-center pt-1">
          <UColorModeButton size="xs" />
        </div>
      </div>
    </div>
  </div>
</template>
