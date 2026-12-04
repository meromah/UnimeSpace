<script setup lang="ts">
// 1:1 port of UserSidebar.jsx from the original React app
// (see docs/react-style-port.md). Owns its own mobile header + drawer.
const auth = useAuthStore()
const api = useApi()
const boards = useBoards()
const route = useRoute()

// Independent requests: run them at the same time (the server render waits for the slower one).
const [{ data: myBoards }, { data: myDescs }] = await Promise.all([
  useAsyncData(
    'sidebar-my-boards',
    () => (auth.isLoggedIn ? boards.mySubscriptions() : Promise.resolve(null)),
    { watch: [() => auth.isLoggedIn] }
  ),
  useAsyncData(
    'sidebar-my-descs',
    () => (auth.isLoggedIn ? api<{ data: Desc[] }>('/me/desc-subscriptions') : Promise.resolve(null)),
    { watch: [() => auth.isLoggedIn] }
  )
])

const createOpen = ref(false)
const userMenuOpen = ref(false)
const mobileMenuOpen = ref(false)
const expanded = reactive<Record<string, boolean>>({})
const userMenuRef = useTemplateRef('userMenuRef')

const createActions = [
  { label: 'Community', to: '/boards/create', icon: 'i-lucide-grid-3x3' },
  { label: 'Post', to: '/boards', icon: 'i-lucide-file-text' },
  { label: 'Test', to: '/descs', icon: 'i-lucide-file-pen' },
  { label: 'Drafts', to: '/descs/my', icon: 'i-lucide-layers' }
]

// /explore, /faq, /playground, /about and /system have no page in this app
// yet; the links are kept so the sidebar matches the React app 1:1.
const exploreLinks = [
  { label: 'Explore', to: '/explore', icon: 'i-lucide-search' },
  { label: 'All Boards', to: '/boards', icon: 'i-lucide-grid-3x3' },
  { label: 'All Descs', to: '/descs', icon: 'i-lucide-book' }
]

const resources = computed(() => [
  ...(auth.user?.has_privileges ? [{ name: 'System', to: '/system' }] : []),
  { name: 'FAQ', to: '/faq' },
  { name: 'Python Playground', to: '/playground' },
  { name: 'About Us', to: '/about' },
  { name: 'Contact Us', to: '/contact' }
])

const { items: recentItems } = useRecentCommunities()

const boardItems = computed(() => (myBoards.value?.data ?? []).map(b => ({ name: b.name, to: `/boards/${b.name}` })))
const descItems = computed(() => (myDescs.value?.data ?? []).map(d => ({ name: d.name, to: `/descs/${d.name}` })))

function toggleSection(id: string) {
  expanded[id] = !expanded[id]
}

function closeMobileMenu() {
  mobileMenuOpen.value = false
}

watch(() => route.path, closeMobileMenu)

onClickOutside(userMenuRef, () => {
  userMenuOpen.value = false
})

onKeyStroke('Escape', () => {
  if (mobileMenuOpen.value) closeMobileMenu()
})

const isLocked = useScrollLock(import.meta.client ? document.body : null)
watch(mobileMenuOpen, (open) => {
  isLocked.value = open
})

async function handleLogout() {
  userMenuOpen.value = false
  await auth.logout()
  await navigateTo('/')
}
</script>

<template>
  <div>
    <!-- Mobile menu overlay -->
    <div
      v-if="mobileMenuOpen"
      class="fixed inset-0 bg-neutral-900/50 z-[95] lg:hidden animate-[fadeIn_0.5s_ease-in_forwards]"
      aria-hidden="true"
      @click="closeMobileMenu"
    />

    <div class="md:flex md:justify-between md:items-center">
      <!-- Mobile header -->
      <div class="md:hidden flex sticky top-0 justify-between items-center bg-white dark:bg-neutral-900 z-[90]">
        <NuxtLink
          to="/"
          class="flex-shrink-0 px-4 py-4"
        >
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="UnimeSpace logo"
                class="dark:hidden"
              >
              <img
                src="/logo_dark.png"
                alt="UnimeSpace logo"
                class="hidden dark:inline"
              >
            </div>
            <span class="text-lg font-semibold text-neutral-900 dark:text-neutral-100 select-none">
              UnimeSpace
            </span>
          </div>
        </NuxtLink>
        <button
          type="button"
          class="lg:hidden z-[100] p-2 rounded-lg hover:bg-primary-blue/10 dark:hover:bg-primary-blue/20 transition-colors duration-200 dark:text-neutral-100"
          :aria-label="mobileMenuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <UIcon
            :name="mobileMenuOpen ? 'i-lucide-x' : 'i-lucide-menu'"
            class="block size-6 text-neutral-900 dark:text-neutral-100"
          />
        </button>
      </div>

      <div
        id="mobile-menu"
        class="fixed top-0 left-0 md:relative h-dvh w-72 md:w-full flex flex-col bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-700 z-[95] transform transition-transform duration-300 ease-in-out md:translate-x-0"
        :class="mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <!-- Logo header -->
        <NuxtLink
          to="/"
          class="flex-shrink-0 px-4 py-4 border-b border-neutral-200 dark:border-neutral-700"
        >
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="UnimeSpace logo"
                class="dark:hidden"
              >
              <img
                src="/logo_dark.png"
                alt="UnimeSpace logo"
                class="hidden dark:inline"
              >
            </div>
            <span class="text-lg font-semibold text-neutral-900 dark:text-neutral-100 select-none">
              UnimeSpace
            </span>
          </div>
        </NuxtLink>

        <!-- Scrollable content -->
        <div class="flex-1 overflow-y-auto px-3 py-4 scrollbar-hide">
          <div
            v-if="auth.isLoggedIn"
            class="space-y-1"
          >
            <!-- Create new -->
            <div class="mb-3">
              <button
                type="button"
                class="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-all"
                @click="createOpen = !createOpen"
              >
                <span class="flex-1 text-left">Create new</span>
                <UIcon
                  name="i-lucide-chevron-down"
                  class="w-4 h-4 text-neutral-400 dark:text-neutral-500 transition-transform duration-200"
                  :class="{ 'rotate-180': createOpen }"
                />
              </button>
              <div
                class="transition-all duration-200 ease-out overflow-hidden"
                :class="createOpen ? 'max-h-48 opacity-100 mt-1' : 'max-h-0 opacity-0'"
              >
                <div class="space-y-0.5 pl-2">
                  <NuxtLink
                    v-for="item in createActions"
                    :key="item.label"
                    :to="item.to"
                    class="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-600 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg transition-all"
                    @click="closeMobileMenu"
                  >
                    <UIcon
                      :name="item.icon"
                      class="w-4 h-4"
                    />
                    <span>{{ item.label }}</span>
                  </NuxtLink>
                </div>
              </div>
            </div>

            <div class="h-px bg-neutral-200 dark:bg-neutral-700 my-2" />

            <!-- Joined communities -->
            <p class="text-sm font-medium text-neutral-700 dark:text-neutral-200">
              Joined Communities
            </p>
            <NavExpandableSection
              id="boards"
              title="Boards"
              icon="i-lucide-grid-3x3"
              :items="boardItems"
              :expanded="!!expanded.boards"
              view-all-to="/boards"
              @toggle="toggleSection"
              @navigate="closeMobileMenu"
            />
            <NavExpandableSection
              id="descs"
              title="Descs"
              icon="i-lucide-book"
              :items="descItems"
              :expanded="!!expanded.descs"
              view-all-to="/descs"
              @toggle="toggleSection"
              @navigate="closeMobileMenu"
            />
            <div class="h-px bg-neutral-200 dark:bg-neutral-700" />
          </div>

          <!-- Recent communities -->
          <NavExpandableSection
            id="recent"
            title="Recent"
            :items="recentItems"
            :expanded="!!expanded.recent"
            @toggle="toggleSection"
            @navigate="closeMobileMenu"
          />
          <div class="h-px bg-neutral-200 dark:bg-neutral-700" />

          <!-- Explore -->
          <div class="py-1">
            <NuxtLink
              v-for="link in exploreLinks"
              :key="link.to"
              :to="link.to"
              class="w-full flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-all group"
              @click="closeMobileMenu"
            >
              <UIcon
                :name="link.icon"
                class="w-4 h-4 text-neutral-400 dark:text-neutral-500"
              />
              <span class="flex-1 text-left">{{ link.label }}</span>
              <UIcon
                name="i-lucide-chevron-right"
                class="w-4 h-4 text-neutral-400 dark:text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </NuxtLink>
          </div>
          <div class="h-px bg-neutral-200 dark:bg-neutral-700" />

          <!-- Resources -->
          <div>
            <NavExpandableSection
              id="resources"
              title="Resources"
              icon="i-lucide-info"
              :items="resources"
              :expanded="!!expanded.resources"
              @toggle="toggleSection"
              @navigate="closeMobileMenu"
            />
            <NavDarkModeSwitch v-if="!auth.isLoggedIn" />
          </div>
        </div>

        <!-- User card -->
        <div
          v-if="!auth.initialized"
          class="flex-shrink-0 border-t border-neutral-200 dark:border-neutral-700 p-2"
        >
          <div class="w-full flex items-center gap-3 px-2 py-3 rounded-lg">
            <div class="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-700 animate-pulse flex-shrink-0" />
            <div class="flex-1 min-w-0">
              <div class="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-1/2 mb-2 animate-pulse" />
              <div class="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-1/3 animate-pulse" />
            </div>
            <div class="w-4 h-4 bg-neutral-200 dark:bg-neutral-700 rounded animate-pulse flex-shrink-0" />
          </div>
        </div>
        <div
          v-else-if="auth.isLoggedIn"
          ref="userMenuRef"
          class="flex-shrink-0 border-t border-neutral-200 dark:border-neutral-700 p-2 relative"
        >
          <button
            type="button"
            class="w-full flex items-center gap-3 px-2 py-3 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-all group"
            @click="userMenuOpen = !userMenuOpen"
          >
            <UserAvatar
              :hash="auth.user?.avatar?.file_hash"
              :alt="auth.user?.name || 'User'"
              class="w-8 h-8 rounded-full object-cover flex-shrink-0"
            />
            <div class="flex-1 min-w-0 text-left">
              <p class="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                {{ auth.user?.name || 'User' }}
              </p>
              <NuxtLink
                :to="`/users/${auth.user?.username}`"
                class="text-xs text-neutral-500 dark:text-neutral-400 truncate cursor-pointer hover:underline"
                @click.stop
              >
                u/{{ auth.user?.username || 'username' }}
              </NuxtLink>
            </div>
            <UIcon
              name="i-lucide-chevron-down"
              class="w-4 h-4 text-neutral-400 dark:text-neutral-500 flex-shrink-0 transition-transform duration-200"
              :class="{ 'rotate-180': userMenuOpen }"
            />
          </button>

          <div
            v-if="userMenuOpen"
            class="absolute bottom-full left-2 right-2 mb-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg overflow-hidden z-[100]"
          >
            <div class="px-4 pt-3 pb-2 text-xs text-neutral-500 dark:text-neutral-400 truncate border-b border-neutral-200 dark:border-neutral-700">
              {{ auth.user?.email || 'no email' }}
            </div>
            <div class="p-1.5">
              <NuxtLink
                to="/me"
                class="w-full flex items-center justify-between px-3 py-2 text-sm text-neutral-700 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-all"
                @click="userMenuOpen = false"
              >
                <span class="flex items-center gap-2">
                  <UIcon
                    name="i-lucide-settings"
                    class="w-4 h-4"
                  />
                  <span>Edit profile</span>
                </span>
              </NuxtLink>
              <NavDarkModeSwitch />
            </div>
            <div class="h-px bg-neutral-200 dark:bg-neutral-700 mx-1.5" />
            <div class="p-1.5">
              <button
                type="button"
                class="w-full flex items-center px-3 py-2 text-sm text-neutral-700 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-all"
                @click="handleLogout"
              >
                <UIcon
                  name="i-lucide-log-out"
                  class="w-4 h-4 mr-2"
                />
                Log out
              </button>
            </div>
          </div>
        </div>
        <div
          v-else
          class="flex items-center justify-center py-2 px-4"
        >
          <NuxtLink
            to="/login"
            class="block w-full py-2 px-4 rounded-lg bg-primary-blue text-white text-base font-medium text-center hover:bg-primary-blue/90 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100 border border-primary-blue dark:border-neutral-100 transition-colors cursor-pointer"
          >
            Login
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
